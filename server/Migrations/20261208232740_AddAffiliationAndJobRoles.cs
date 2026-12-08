using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Server.Migrations
{
    /// <summary>
    /// מפריד בין "מי האדם" לבין "מה הוא עשה במשרה":
    /// לאדם יש שייכות וארגון אחד במקום סוג, ולכל אדם במשרה יש תפקיד במקום הסימון "ערוץ".
    /// </summary>
    public partial class AddAffiliationAndJobRoles : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. הקשרים הישנים של האדם לחברה ולחברת השמה
            migrationBuilder.DropForeignKey(name: "FK_People_Organizations_AgencyId", table: "People");
            migrationBuilder.DropForeignKey(name: "FK_People_Organizations_CompanyId", table: "People");

            // 2. העמודות והטבלה החדשות
            migrationBuilder.AddColumn<string>(name: "Affiliation", table: "People", type: "character varying(20)", maxLength: 20, nullable: true);
            migrationBuilder.AddColumn<Guid>(name: "OrganizationId", table: "People", type: "uuid", nullable: true);

            migrationBuilder.CreateTable(
                name: "JobPeople",
                columns: table => new
                {
                    ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                    PersonId = table.Column<Guid>(type: "uuid", nullable: false),
                    Role = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_JobPeople", x => new { x.ApplicationId, x.PersonId });
                    table.ForeignKey(
                        name: "FK_JobPeople_Applications_ApplicationId",
                        column: x => x.ApplicationId,
                        principalTable: "Applications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_JobPeople_People_PersonId",
                        column: x => x.PersonId,
                        principalTable: "People",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // 3. הסבת הנתונים הקיימים
            migrationBuilder.Sql(DataConversionSql);

            // 4. מה שהוחלף, אחרי שהתוכן שלו הועבר
            migrationBuilder.DropTable(name: "ApplicationContacts");
            migrationBuilder.DropIndex(name: "IX_People_AgencyId", table: "People");
            migrationBuilder.DropIndex(name: "IX_People_CompanyId", table: "People");
            migrationBuilder.DropColumn(name: "AgencyId", table: "People");
            migrationBuilder.DropColumn(name: "CompanyId", table: "People");
            migrationBuilder.DropColumn(name: "Kind", table: "People");

            // 5. אינדקסים וקשרים
            migrationBuilder.CreateIndex(name: "IX_JobPeople_PersonId", table: "JobPeople", column: "PersonId");
            migrationBuilder.CreateIndex(name: "IX_People_OrganizationId", table: "People", column: "OrganizationId");

            migrationBuilder.AddForeignKey(
                name: "FK_People_Organizations_OrganizationId",
                table: "People",
                column: "OrganizationId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // הסוג של איש הקשר והסימון "ערוץ" הופכים לשייכות ולתפקיד, ואין דרך מדויקת להחזיר אותם.
            // לחזרה לגרסה הקודמת: שחזור של גיבוי המסד מלפני העדכון.
            throw new NotSupportedException("אין חזרה אוטומטית מהשייכות ומהתפקידים במשרה. שחזר גיבוי.");
        }

        /// <summary>
        /// מעביר את "סוג איש הקשר" ואת הסימון "ערוץ" למודל החדש:
        /// - הארגון של האדם: חברת ההשמה למגייסת בחברת השמה, והחברה לכל השאר.
        ///   אם חסר, לוקחים את השני.
        /// - שייכות: "עובד בארגון" למי שיש לו ארגון. לשאר השייכות לא ידועה.
        /// - כדי שהסוג הישן לא ילך לאיבוד, הוא נכתב בכותרת כשהכותרת ריקה:
        ///   מגייסת (בחברה או בחברת השמה) ← "מגייסת", מנהל מגייס ← "מנהל מגייס".
        ///   עובד נשאר בלי כותרת: הוא מסומן כ"מפנה" במשרות שלו.
        /// - תפקיד במשרה: מי שסומן כערוץ בפוסט הוא המפרסם, ובפנייה הוא המגייס.
        ///   כל השאר לפי הסוג הישן: מגייסת ← מגייס, עובד ← מפנה, מנהל מגייס ← מנהל מגייס.
        /// </summary>
        private const string DataConversionSql = """
            UPDATE "People"
            SET "OrganizationId" = CASE
                WHEN "Kind" = 'Agency' THEN coalesce("AgencyId", "CompanyId")
                ELSE coalesce("CompanyId", "AgencyId")
            END;

            UPDATE "People"
            SET "Affiliation" = 'Employee'
            WHERE "OrganizationId" IS NOT NULL;

            UPDATE "People"
            SET "Title" = CASE "Kind"
                WHEN 'Internal' THEN 'מגייסת'
                WHEN 'Agency' THEN 'מגייסת'
                WHEN 'HiringManager' THEN 'מנהל מגייס'
            END
            WHERE "Title" IS NULL AND "Kind" IN ('Internal', 'Agency', 'HiringManager');

            INSERT INTO "JobPeople" ("ApplicationId", "PersonId", "Role")
            SELECT c."ApplicationId", c."PersonId", CASE
                WHEN c."IsChannel" AND a."PostingKind" = 'Post' THEN 'Publisher'
                WHEN c."IsChannel" AND a."PostingKind" = 'Outreach' THEN 'Recruiter'
                WHEN p."Kind" = 'Referrer' THEN 'Referrer'
                WHEN p."Kind" = 'HiringManager' THEN 'HiringManager'
                ELSE 'Recruiter'
            END
            FROM "ApplicationContacts" c
            JOIN "People" p ON p."Id" = c."PersonId"
            JOIN "Applications" a ON a."Id" = c."ApplicationId";
            """;
    }
}
