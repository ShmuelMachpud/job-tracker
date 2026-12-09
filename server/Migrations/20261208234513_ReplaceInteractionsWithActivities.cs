using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Server.Migrations
{
    /// <summary>
    /// יומן הקשר עם המגייסים הופך ליומן פעולות אחד: לכל פעולה יש סוג,
    /// והיא יכולה להיות קשורה לאדם, למשרה, לארגון, או לאף אחד מהם.
    /// </summary>
    public partial class ReplaceInteractionsWithActivities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. הטבלה החדשה
            migrationBuilder.CreateTable(
                name: "Activities",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    Date = table.Column<DateOnly>(type: "date", nullable: false),
                    Channel = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    Summary = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    PersonId = table.Column<Guid>(type: "uuid", nullable: true),
                    ApplicationId = table.Column<Guid>(type: "uuid", nullable: true),
                    OrganizationId = table.Column<Guid>(type: "uuid", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Activities", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Activities_Applications_ApplicationId",
                        column: x => x.ApplicationId,
                        principalTable: "Applications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Activities_Organizations_OrganizationId",
                        column: x => x.OrganizationId,
                        principalTable: "Organizations",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_Activities_People_PersonId",
                        column: x => x.PersonId,
                        principalTable: "People",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            // 2. הסבת הרשומות הקיימות, ואז מחיקת הטבלה הישנה
            migrationBuilder.Sql(DataConversionSql);
            migrationBuilder.DropTable(name: "Interactions");

            // 3. אינדקסים
            migrationBuilder.CreateIndex(
                name: "IX_Activities_ApplicationId",
                table: "Activities",
                column: "ApplicationId");

            migrationBuilder.CreateIndex(
                name: "IX_Activities_OrganizationId",
                table: "Activities",
                column: "OrganizationId");

            migrationBuilder.CreateIndex(
                name: "IX_Activities_PersonId",
                table: "Activities",
                column: "PersonId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // פעולה בלי אדם, או מסוג שאין לו כיוון, לא נכנסת ליומן הקשר הישן.
            // לחזרה לגרסה הקודמת: שחזור של גיבוי המסד מלפני העדכון.
            throw new NotSupportedException("אין חזרה אוטומטית מיומן הפעולות. שחזר גיבוי.");
        }

        /// <summary>
        /// כל רשומה ביומן הקשר הופכת לפעולה מול אותו אדם ועל אותה משרה, עם אותו תאריך, ערוץ ותקציר:
        /// - שיחת טלפון ← "שיחת טלפון".
        /// - פגישה ← "אחר" (הערוץ "פגישה" והתקציר נשמרים).
        /// - כל השאר לפי הכיוון: "אני פניתי" ← "שלחתי הודעה", "פנו אליי" ← "קיבלתי הודעה".
        /// </summary>
        private const string DataConversionSql = """
            INSERT INTO "Activities"
                ("Id", "Type", "Date", "Channel", "Summary", "PersonId", "ApplicationId", "OrganizationId", "CreatedAt", "UpdatedAt")
            SELECT "Id",
                CASE
                    WHEN "Channel" = 'Phone' THEN 'PhoneCall'
                    WHEN "Channel" = 'Meeting' THEN 'Other'
                    WHEN "Direction" = 'Incoming' THEN 'ReceivedMessage'
                    ELSE 'SentMessage'
                END,
                "Date", "Channel", "Summary", "PersonId", "ApplicationId", NULL, "CreatedAt", "UpdatedAt"
            FROM "Interactions";
            """;
    }
}
