using Server.Common;
using Server.Features.Applications.Entities;
using Server.Features.DataCompletion.Contracts;
using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Services;

/// <summary>
/// התיקונים המהירים של מסך השלמת הנתונים. הרשימות עצמן מחושבות באתר, מהנתונים שכבר נטענו.
/// </summary>
public interface IDataCompletionService
{
    Task<Result<JobApplication>> FixJobAsync(Guid id, JobFixRequest request);
    Task<Result<Person>> FixPersonAsync(Guid id, PersonFixRequest request);
}
