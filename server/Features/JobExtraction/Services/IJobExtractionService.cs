using Server.Common;
using Server.Features.JobExtraction.Contracts;

namespace Server.Features.JobExtraction.Services;

public interface IJobExtractionService
{
    Task<Result<JobDetailsSuggestion>> ExtractAsync(
        ExtractJobRequest request,
        CancellationToken cancellationToken
    );
}
