namespace Server.Features.Applications.Entities;

public record StatusChange(ApplicationStatus Status, DateTimeOffset At);