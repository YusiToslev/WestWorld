using WestWorld.Core.Models.Colors;

namespace WestWorld.Core.Services.Interfaces;

public interface IColorService
{
    Task<IEnumerable<ColorDto>> GetAllAsync();
    Task<ColorDto> GetByIdAsync(string id);
    Task<ColorDto> CreateAsync(CreateColorDto dto);
    Task<ColorDto> UpdateAsync(string id, UpdateColorDto dto);
    Task DeleteAsync(string id);
}