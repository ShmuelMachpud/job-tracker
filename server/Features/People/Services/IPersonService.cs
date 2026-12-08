using Server.Common;
using Server.Features.People.Contracts;
using Server.Features.People.Entities;

namespace Server.Features.People.Services;

public interface IPersonService
{
    Task<IReadOnlyList<Person>> GetAllAsync();
    Task<Person?> GetByIdAsync(Guid id);
    Task<Result<Person>> CreateAsync(PersonRequest request);
    Task<Result<Person>> UpdateAsync(Guid id, PersonRequest request);
    Task<bool> DeleteAsync(Guid id);
}
