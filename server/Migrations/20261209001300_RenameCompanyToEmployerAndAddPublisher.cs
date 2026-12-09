using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Server.Migrations
{
    /// <summary>
    /// "חברה" במשרה נקראת עכשיו "חברה מעסיקה" (EmployerId), ונוסף שדה "מי פרסם".
    /// שינוי השם לא נוגע בנתונים, והמפרסם של המשרות הקיימות ממולא מהפרטים שכבר יש בהן.
    /// </summary>
    public partial class RenameCompanyToEmployerAndAddPublisher : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Applications_Organizations_CompanyId",
                table: "Applications");

            migrationBuilder.RenameColumn(
                name: "CompanyId",
                table: "Applications",
                newName: "EmployerId");

            migrationBuilder.RenameIndex(
                name: "IX_Applications_CompanyId",
                table: "Applications",
                newName: "IX_Applications_EmployerId");

            migrationBuilder.AddColumn<string>(
                name: "Publisher",
                table: "Applications",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.Sql(FillPublisherSql);

            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Organizations_EmployerId",
                table: "Applications",
                column: "EmployerId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Applications_Organizations_EmployerId",
                table: "Applications");

            migrationBuilder.DropColumn(
                name: "Publisher",
                table: "Applications");

            migrationBuilder.RenameColumn(
                name: "EmployerId",
                table: "Applications",
                newName: "CompanyId");

            migrationBuilder.RenameIndex(
                name: "IX_Applications_EmployerId",
                table: "Applications",
                newName: "IX_Applications_CompanyId");

            migrationBuilder.AddForeignKey(
                name: "FK_Applications_Organizations_CompanyId",
                table: "Applications",
                column: "CompanyId",
                principalTable: "Organizations",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <summary>
        /// המפרסם של המשרות הקיימות:
        /// - יש במשרה אדם בתפקיד "מפרסם" ← אדם.
        /// - מודעה בלינקדאין ← חברת ההשמה אם יש, אחרת החברה המעסיקה אם ידועה.
        /// - כל השאר (פנייה, משרות בלי סוג) ← לא ידוע.
        /// </summary>
        private const string FillPublisherSql = """
            UPDATE "Applications" a
            SET "Publisher" = CASE
                WHEN EXISTS (
                    SELECT 1 FROM "JobPeople" p
                    WHERE p."ApplicationId" = a."Id" AND p."Role" = 'Publisher'
                ) THEN 'Person'
                WHEN a."PostingKind" = 'Listing' AND a."AgencyId" IS NOT NULL THEN 'Agency'
                WHEN a."PostingKind" = 'Listing' AND a."EmployerId" IS NOT NULL THEN 'Employer'
            END;
            """;
    }
}
