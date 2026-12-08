using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace UniVibe.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class addQueryFilter : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_EventAttendees_EventId_UserId",
                table: "EventAttendees");

            migrationBuilder.DropIndex(
                name: "IX_AcademicDirectories_Email",
                table: "AcademicDirectories");

            migrationBuilder.CreateIndex(
                name: "IX_EventAttendees_EventId_UserId",
                table: "EventAttendees",
                columns: new[] { "EventId", "UserId" },
                unique: true,
                filter: "\"IsDeleted\" = false");

            migrationBuilder.CreateIndex(
                name: "IX_AcademicDirectories_Email",
                table: "AcademicDirectories",
                column: "Email",
                unique: true,
                filter: "\"IsDeleted\" = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_EventAttendees_EventId_UserId",
                table: "EventAttendees");

            migrationBuilder.DropIndex(
                name: "IX_AcademicDirectories_Email",
                table: "AcademicDirectories");

            migrationBuilder.CreateIndex(
                name: "IX_EventAttendees_EventId_UserId",
                table: "EventAttendees",
                columns: new[] { "EventId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AcademicDirectories_Email",
                table: "AcademicDirectories",
                column: "Email",
                unique: true);
        }
    }
}
