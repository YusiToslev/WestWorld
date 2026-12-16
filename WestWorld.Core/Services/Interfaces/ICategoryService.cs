using WestWorld.Core.Models.Categories;

namespace WestWorld.Core.Services.Interfaces;

public interface ICategoryService
{
    Task<IEnumerable<CategoryDto>> GetAllAsync();
    Task<CategoryDto> GetByIdAsync(string id);
    Task<CategoryDto> CreateAsync(CreateCategoryDto dto);
    Task<CategoryDto> UpdateAsync(string id, UpdateCategoryDto dto);
    Task DeleteAsync(string id);
}