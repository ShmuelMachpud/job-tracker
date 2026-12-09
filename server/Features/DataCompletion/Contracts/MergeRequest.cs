namespace Server.Features.DataCompletion.Contracts;

/// <summary>
/// מיזוג של שתי כפילויות: KeepId נשאר, ו־RemoveId נמחק אחרי שכל מה שמקושר אליו עובר ל־KeepId.
/// </summary>
public record MergeRequest(Guid? KeepId, Guid? RemoveId);
