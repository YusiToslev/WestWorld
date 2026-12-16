using WestWorld.Core.Models.Sizes;

namespace WestWorld.Core.Services.Interfaces;

public interface ISizeService
{
    Task<IEnumerable<SizeDto>> GetAllAsync();
    Task<SizeDto> GetByIdAsync(string id);
    Task<SizeDto> CreateAsync(CreateSizeDto dto);
    Task<SizeDto> UpdateAsync(string id, UpdateSizeDto dto);
    Task DeleteAsync(string id);
}