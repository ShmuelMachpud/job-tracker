using Server.Features.Applications.Entities;

namespace Server.Features.Applications.Contracts;

public record ChangeStatusRequest(ApplicationStatus? Status);
