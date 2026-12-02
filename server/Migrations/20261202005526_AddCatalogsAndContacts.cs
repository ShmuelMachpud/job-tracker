using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Server.Migrations
{
    /// <summary>
    /// חברות, חברות השמה ופלטפורמות כרשימות מנוהלות, ואנשי קשר מרובים למשרה.
    /// כולל הסבה של הטקסט החופשי הקיים (חברה, מקור, איש קשר) לרשימות החדשות.
    /// </summary>
    public partial class AddCatalogsAndContacts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. הטבלאות החדשות
            migrationBuilder.CreateTable(
                name: "Companies",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Website = table.Column<string>(type: "text", nullable: true),
                    CareersUrl = table.Column<string>(type: "text", nullable: true),
                    LinkedIn = table.Column<string>(type: "text", nullable: true),
                    Industry = table.Column<string>(type: "text", nullable: true),
                    Notes = table.Column<string>(type: "text", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Companies", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Agencies",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Website = table.Column<string>(type: "text", nullable: true),
                    LinkedIn = table.Column<string>(type: "text", nullable: true),
                    Phone = table.Column<string>(type: "text", nullable: true),
                    Email = table.Column<string>(type: "text", nullable: true),
                    Notes = table.Column<string>(type: "text", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Agencies", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Platforms",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Template = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Website = table.Column<string>(type: "text", nullable: true),
                    Notes = table.Column<string>(type: "text", nullable: true),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Platforms", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ApplicationContacts",
                columns: table => new
                {
                    ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                    RecruiterId = table.Column<Guid>(type: "uuid", nullable: false),
                    IsChannel = table.Column<bool>(type: "boolean", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ApplicationContacts", x => new { x.ApplicationId, x.RecruiterId });
                    table.ForeignKey(
                        name: "FK_ApplicationContacts_Applications_ApplicationId",
                        column: x => x.ApplicationId,
                        principalTable: "Applications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ApplicationContacts_Recruiters_RecruiterId",
                        column: x => x.RecruiterId,
                        principalTable: "Recruiters",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            // 2. העמודות החדשות
            migrationBuilder.AddColumn<Guid>(name: "AgencyId", table: "Recruiters", type: "uuid", nullable: true);
            migrationBuilder.AddColumn<Guid>(name: "CompanyId", table: "Recruiters", type: "uuid", nullable: true);
            migrationBuilder.AddColumn<string>(name: "Title", table: "Recruiters", type: "text", nullable: true);
            migrationBuilder.AddColumn<Guid>(name: "CompanyId", table: "Applications", type: "uuid", nullable: true);
            migrationBuilder.AddColumn<Guid>(name: "AgencyId", table: "Applications", type: "uuid", nullable: true);
            migrationBuilder.AddColumn<Guid>(name: "PlatformId", table: "Applications", type: "uuid", nullable: true);

            // 3. הסבת הנתונים הקיימים
            migrationBuilder.Sql(DataConversionSql);

            // 4. העמודות הישנות, אחרי שהתוכן שלהן הועבר
            migrationBuilder.DropForeignKey(name: "FK_Applications_Recruiters_RecruiterId", table: "Applications");
            migrationBuilder.DropIndex(name: "IX_Applications_RecruiterId", table: "Applications");
            migrationBuilder.DropColumn(name: "RecruiterId", table: "Applications");
            migrationBuilder.DropColumn(name: "Company", table: "Applications");
            migrationBuilder.DropColumn(name: "Contact", table: "Applications");
            migrationBuilder.DropColumn(name: "Source", table: "Applications");
            migrationBuilder.DropColumn(name: "Company", table: "Recruiters");

            // 5. אינדקסים וקשרים
            migrationBuilder.CreateIndex(name: "IX_Companies_Name", table: "Companies", column: "Name", unique: true);
            migrationBuilder.CreateIndex(name: "IX_Agencies_Name", table: "Agencies", column: "Name", unique: true);
            migrationBuilder.CreateIndex(name: "IX_Platforms_Name", table: "Platforms", column: "Name", unique: true);
            migrationBuilder.CreateIndex(name: "IX_ApplicationContacts_RecruiterId", table: "ApplicationContacts", column: "RecruiterId");
            migrationBuilder.CreateIndex(name: "IX_Recruiters_AgencyId", table: "Recruiters", column: "AgencyId");
            migrationBuilder.CreateIndex(name: "IX_Recruiters_CompanyId", table: "Recruiters", column: "CompanyId");
            migrationBuilder.CreateIndex(name: "IX_Applications_AgencyId", table: "Applications", column: "AgencyId");
            migrationBuilder.CreateIndex(name: "IX_Applications_CompanyId", table: "Applications", column: "CompanyId");
            migrationBuilder.CreateIndex(name: "IX_Applications_PlatformId", table: "Applications", column: "PlatformId");

            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Agencies_AgencyId",
                table: "Applications",
                column: "AgencyId",
                principalTable: "Agencies",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Companies_CompanyId",
                table: "Applications",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Platforms_PlatformId",
                table: "Applications",
                column: "PlatformId",
                principalTable: "Platforms",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Recruiters_Agencies_AgencyId",
                table: "Recruiters",
                column: "AgencyId",
                principalTable: "Agencies",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Recruiters_Companies_CompanyId",
                table: "Recruiters",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // ההסבה מאחדת שמות ומעבירה טקסט להערות, ואין דרך מדויקת להחזיר אותה אחורה.
            // לחזרה לגרסה הקודמת: שחזור של גיבוי המסד מלפני העדכון.
            throw new NotSupportedException("אין חזרה אוטומטית מההסבה לרשימות המנוהלות. שחזר גיבוי.");
        }

        /// <summary>
        /// מעביר את הטקסט החופשי לרשימות המנוהלות:
        /// - פלטפורמות: ששת הפלטפורמות שאיתן מתחילים.
        /// - חברות: שם אחד לכל חברה, מהמשרות ומאנשי קשר שאינם מחברת השמה ("לא צוין" = חברה לא ידועה).
        /// - חברות השמה: מהשדה "חברה" של מגייסים מסוג חברת השמה.
        /// - המגייס של משרה הופך לאיש הקשר שמסומן כערוץ.
        /// - "מקור" שהוא שם של פלטפורמה מקשר אליה. מקור אחר עובר להערות, וכך גם "איש קשר".
        /// שמות מושווים בלי הבדל בין אותיות גדולות וקטנות ובלי רווחים בקצוות.
        /// </summary>
        private const string DataConversionSql = """
            INSERT INTO "Platforms" ("Id", "Name", "Template", "Website", "Notes", "IsActive", "CreatedAt", "UpdatedAt")
            VALUES
                (gen_random_uuid(), 'LinkedIn', 'LinkedIn', 'https://www.linkedin.com', NULL, TRUE, now(), now()),
                (gen_random_uuid(), 'AllJobs', 'JobBoard', 'https://www.alljobs.co.il', NULL, TRUE, now(), now()),
                (gen_random_uuid(), 'Jobspace', 'JobBoard', NULL, NULL, TRUE, now(), now()),
                (gen_random_uuid(), 'קבוצות וואטסאפ', 'MessageGroup', NULL, NULL, TRUE, now(), now()),
                (gen_random_uuid(), 'Instinct', 'AiAgent', NULL, NULL, TRUE, now(), now()),
                (gen_random_uuid(), 'אתר החברה', 'CompanySite', NULL, NULL, TRUE, now(), now());

            INSERT INTO "Companies" ("Id", "Name", "CreatedAt", "UpdatedAt")
            SELECT gen_random_uuid(), MIN(name), now(), now()
            FROM (
                SELECT btrim("Company") AS name FROM "Applications"
                UNION ALL
                SELECT btrim("Company") FROM "Recruiters" WHERE "Kind" <> 'Agency'
            ) AS names
            WHERE name IS NOT NULL AND name <> '' AND name <> 'לא צוין'
            GROUP BY lower(name);

            INSERT INTO "Agencies" ("Id", "Name", "CreatedAt", "UpdatedAt")
            SELECT gen_random_uuid(), MIN(btrim("Company")), now(), now()
            FROM "Recruiters"
            WHERE "Kind" = 'Agency' AND btrim(coalesce("Company", '')) <> ''
            GROUP BY lower(btrim("Company"));

            UPDATE "Applications" a
            SET "CompanyId" = c."Id"
            FROM "Companies" c
            WHERE lower(btrim(a."Company")) = lower(c."Name");

            UPDATE "Recruiters" r
            SET "CompanyId" = c."Id"
            FROM "Companies" c
            WHERE r."Kind" <> 'Agency' AND lower(btrim(r."Company")) = lower(c."Name");

            UPDATE "Recruiters" r
            SET "AgencyId" = g."Id"
            FROM "Agencies" g
            WHERE r."Kind" = 'Agency' AND lower(btrim(r."Company")) = lower(g."Name");

            INSERT INTO "ApplicationContacts" ("ApplicationId", "RecruiterId", "IsChannel")
            SELECT "Id", "RecruiterId", TRUE
            FROM "Applications"
            WHERE "RecruiterId" IS NOT NULL;

            UPDATE "Applications" a
            SET "PlatformId" = p."Id"
            FROM "Platforms" p
            WHERE lower(btrim(a."Source")) = lower(p."Name");

            UPDATE "Applications"
            SET "Notes" = concat_ws(E'\n',
                NULLIF(btrim("Notes"), ''),
                CASE WHEN "PlatformId" IS NULL AND btrim(coalesce("Source", '')) <> ''
                    THEN 'מקור: ' || btrim("Source") END,
                CASE WHEN btrim(coalesce("Contact", '')) <> ''
                    THEN 'איש קשר: ' || btrim("Contact") END)
            WHERE ("PlatformId" IS NULL AND btrim(coalesce("Source", '')) <> '')
               OR btrim(coalesce("Contact", '')) <> '';
            """;
    }
}
