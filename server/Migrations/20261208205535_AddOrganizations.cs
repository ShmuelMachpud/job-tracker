using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Server.Migrations
{
    /// <summary>
    /// רשימה אחת של ארגונים במקום שתי רשימות נפרדות של חברות וחברות השמה.
    /// לכל ארגון סוג: חברה מעסיקה או חברת השמה. המזהים נשמרים, ולכן הקישורים הקיימים לא משתנים.
    /// </summary>
    public partial class AddOrganizations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. הקשרים הישנים, לחברות ולחברות השמה
            migrationBuilder.DropForeignKey(name: "FK_Applications_Agencies_AgencyId", table: "Applications");
            migrationBuilder.DropForeignKey(name: "FK_Applications_Companies_CompanyId", table: "Applications");
            migrationBuilder.DropForeignKey(name: "FK_Recruiters_Agencies_AgencyId", table: "Recruiters");
            migrationBuilder.DropForeignKey(name: "FK_Recruiters_Companies_CompanyId", table: "Recruiters");

            // 2. הטבלה החדשה
            migrationBuilder.CreateTable(
                name: "Organizations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Type = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Website = table.Column<string>(type: "text", nullable: true),
                    CareersUrl = table.Column<string>(type: "text", nullable: true),
                    LinkedIn = table.Column<string>(type: "text", nullable: true),
                    Industry = table.Column<string>(type: "text", nullable: true),
                    Phone = table.Column<string>(type: "text", nullable: true),
                    Email = table.Column<string>(type: "text", nullable: true),
                    Notes = table.Column<string>(type: "text", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Organizations", x => x.Id);
                });

            migrationBuilder.CreateIndex(name: "IX_Organizations_Name", table: "Organizations", column: "Name", unique: true);

            // 3. העברת הנתונים
            migrationBuilder.Sql(DataConversionSql);

            // 4. הטבלאות הישנות, אחרי שהתוכן שלהן הועבר
            migrationBuilder.DropTable(name: "Agencies");
            migrationBuilder.DropTable(name: "Companies");

            // 5. הקשרים החדשים: גם החברה וגם חברת ההשמה הן ארגונים
            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Organizations_AgencyId",
                table: "Applications",
                column: "AgencyId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Organizations_CompanyId",
                table: "Applications",
                column: "CompanyId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Recruiters_Organizations_AgencyId",
                table: "Recruiters",
                column: "AgencyId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Recruiters_Organizations_CompanyId",
                table: "Recruiters",
                column: "CompanyId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // חברה וחברת השמה עם אותו שם מתאחדות לארגון אחד, ואין דרך מדויקת להפריד אותן בחזרה.
            // לחזרה לגרסה הקודמת: שחזור של גיבוי המסד מלפני העדכון.
            throw new NotSupportedException("אין חזרה אוטומטית מהאיחוד לרשימת הארגונים. שחזר גיבוי.");
        }

        /// <summary>
        /// מעביר את החברות ואת חברות ההשמה לרשימת הארגונים:
        /// - כל חברה הופכת לארגון מסוג "חברה מעסיקה", עם אותו מזהה. כך המשרות ואנשי הקשר נשארים מקושרים.
        /// - כל חברת השמה הופכת לארגון מסוג "חברת השמה", עם אותו מזהה.
        /// - חברת השמה עם שם של חברה קיימת מתאחדת איתה לארגון אחד מסוג "חברת השמה":
        ///   שדות ריקים מתמלאים, ההערות של שתיהן נשמרות, והמשרות ואנשי הקשר עוברים לארגון המאוחד.
        /// שמות מושווים בלי הבדל בין אותיות גדולות וקטנות ובלי רווחים בקצוות.
        /// </summary>
        private const string DataConversionSql = """
            INSERT INTO "Organizations"
                ("Id", "Name", "Type", "Website", "CareersUrl", "LinkedIn", "Industry", "Phone", "Email", "Notes", "CreatedAt", "UpdatedAt")
            SELECT "Id", "Name", 'Employer', "Website", "CareersUrl", "LinkedIn", "Industry", NULL, NULL, "Notes", "CreatedAt", "UpdatedAt"
            FROM "Companies";

            INSERT INTO "Organizations"
                ("Id", "Name", "Type", "Website", "CareersUrl", "LinkedIn", "Industry", "Phone", "Email", "Notes", "CreatedAt", "UpdatedAt")
            SELECT g."Id", g."Name", 'Agency', g."Website", NULL, g."LinkedIn", NULL, g."Phone", g."Email", g."Notes", g."CreatedAt", g."UpdatedAt"
            FROM "Agencies" g
            WHERE NOT EXISTS (
                SELECT 1 FROM "Companies" c WHERE lower(btrim(c."Name")) = lower(btrim(g."Name"))
            );

            UPDATE "Organizations" o
            SET "Type" = 'Agency',
                "Website" = coalesce(o."Website", g."Website"),
                "LinkedIn" = coalesce(o."LinkedIn", g."LinkedIn"),
                "Phone" = g."Phone",
                "Email" = g."Email",
                "Notes" = CASE
                    WHEN o."Notes" IS NULL THEN g."Notes"
                    WHEN g."Notes" IS NULL THEN o."Notes"
                    ELSE o."Notes" || E'\n\n' || g."Notes"
                END,
                "CreatedAt" = least(o."CreatedAt", g."CreatedAt"),
                "UpdatedAt" = greatest(o."UpdatedAt", g."UpdatedAt")
            FROM "Agencies" g
            WHERE lower(btrim(o."Name")) = lower(btrim(g."Name")) AND o."Id" <> g."Id";

            UPDATE "Applications" a
            SET "AgencyId" = o."Id"
            FROM "Agencies" g
            JOIN "Organizations" o ON lower(btrim(o."Name")) = lower(btrim(g."Name"))
            WHERE a."AgencyId" = g."Id" AND o."Id" <> g."Id";

            UPDATE "Recruiters" r
            SET "AgencyId" = o."Id"
            FROM "Agencies" g
            JOIN "Organizations" o ON lower(btrim(o."Name")) = lower(btrim(g."Name"))
            WHERE r."AgencyId" = g."Id" AND o."Id" <> g."Id";
            """;
    }
}
