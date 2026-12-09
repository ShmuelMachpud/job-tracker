using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Server.Migrations
{
    /// <summary>
    /// אנשי הקשר נקראים מעכשיו "אנשים": הטבלה Recruiters הופכת ל־People,
    /// והעמודות RecruiterId הופכות ל־PersonId. שינוי שם בלבד, בלי שינוי בנתונים, ואפשר לחזור ממנו.
    /// </summary>
    public partial class RenameRecruitersToPeople : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            Rename(migrationBuilder, from: ("Recruiters", "Recruiter"), to: ("People", "Person"));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            Rename(migrationBuilder, from: ("People", "Person"), to: ("Recruiters", "Recruiter"));
        }

        /// <summary>
        /// שינוי שם בלבד: הטבלה, עמודות המפתח שמצביעות אליה, והאינדקסים והקשרים שלהן.
        /// השורות עצמן לא נמחקות ולא מועתקות.
        /// </summary>
        private static void Rename(
            MigrationBuilder migrationBuilder,
            (string Table, string Entity) from,
            (string Table, string Entity) to)
        {
            var fromId = $"{from.Entity}Id";
            var toId = $"{to.Entity}Id";

            // הקשרים לטבלה נמחקים ונוצרים מחדש בשם החדש
            migrationBuilder.DropForeignKey(name: $"FK_ApplicationContacts_{from.Table}_{fromId}", table: "ApplicationContacts");
            migrationBuilder.DropForeignKey(name: $"FK_Interactions_{from.Table}_{fromId}", table: "Interactions");

            // הטבלה עצמה, המפתח הראשי שלה, והקשרים שלה לארגונים
            migrationBuilder.RenameTable(name: from.Table, newName: to.Table);
            migrationBuilder.Sql($"""ALTER TABLE "{to.Table}" RENAME CONSTRAINT "PK_{from.Table}" TO "PK_{to.Table}";""");
            migrationBuilder.Sql($"""ALTER TABLE "{to.Table}" RENAME CONSTRAINT "FK_{from.Table}_Organizations_AgencyId" TO "FK_{to.Table}_Organizations_AgencyId";""");
            migrationBuilder.Sql($"""ALTER TABLE "{to.Table}" RENAME CONSTRAINT "FK_{from.Table}_Organizations_CompanyId" TO "FK_{to.Table}_Organizations_CompanyId";""");
            migrationBuilder.RenameIndex(name: $"IX_{from.Table}_AgencyId", table: to.Table, newName: $"IX_{to.Table}_AgencyId");
            migrationBuilder.RenameIndex(name: $"IX_{from.Table}_CompanyId", table: to.Table, newName: $"IX_{to.Table}_CompanyId");

            // העמודות שמצביעות לטבלה
            migrationBuilder.RenameColumn(name: fromId, table: "ApplicationContacts", newName: toId);
            migrationBuilder.RenameIndex(name: $"IX_ApplicationContacts_{fromId}", table: "ApplicationContacts", newName: $"IX_ApplicationContacts_{toId}");
            migrationBuilder.RenameColumn(name: fromId, table: "Interactions", newName: toId);
            migrationBuilder.RenameIndex(name: $"IX_Interactions_{fromId}", table: "Interactions", newName: $"IX_Interactions_{toId}");

            migrationBuilder.AddForeignKey(
                name: $"FK_ApplicationContacts_{to.Table}_{toId}",
                table: "ApplicationContacts",
                column: toId,
                principalTable: to.Table,
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: $"FK_Interactions_{to.Table}_{toId}",
                table: "Interactions",
                column: toId,
                principalTable: to.Table,
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
