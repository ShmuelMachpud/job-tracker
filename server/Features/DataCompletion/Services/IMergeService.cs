using Server.Common;
using Server.Features.DataCompletion.Contracts;
using Server.Features.Organizations.Entities;
using Server.Features.People.Entities;

namespace Server.Features.DataCompletion.Services;

/// <summary>מיזוג כפילויות: שני אנשים, או שני ארגונים, הופכים לאחד.</summary>
public interface IMergeService
{
    Task<Result<Person>> MergePeopleAsync(MergeRequest request);
    Task<Result<Organization>> MergeOrganizationsAsync(MergeRequest request);
}
