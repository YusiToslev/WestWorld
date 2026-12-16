using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Categories;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class CategoryService : ICategoryService
{
    private readonly IRepository<Category> _categoryRepo;
    private readonly IRepository<Product> _productRepo;

    public CategoryService(
        IRepository<Category> categoryRepo,
        IRepository<Product> productRepo)
    {
        _categoryRepo = categoryRepo;
        _productRepo = productRepo;
    }

    public async Task<IEnumerable<CategoryDto>> GetAllAsync()
    {
        return await _categoryRepo.AllReadOnly()
            .OrderBy(c => c.Name)
            .Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                ProductCount = c.Products.Count
            })
            .ToListAsync();
    }

    public async Task<CategoryDto> GetByIdAsync(string id)
    {
        var category = await _categoryRepo.AllReadOnly()
            .Where(c => c.Id == id)
            .Select(c => new CategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                ProductCount = c.Products.Count
            })
            .FirstOrDefaultAsync();

        return category ?? throw new NotFoundException($"Category with ID '{id}' was not found.");
    }

    public async Task<CategoryDto> CreateAsync(CreateCategoryDto dto)
    {
        var name = dto.Name.Trim();
        var exists = await _categoryRepo.AllReadOnly()
            .AnyAsync(c => c.Name.ToLower() == name.ToLower());

        if (exists)
        {
            throw new ConflictException($"Category '{name}' already exists.");
        }

        var category = new Category
        {
            Name = name,
            Description = dto.Description.Trim()
        };

        await _categoryRepo.AddAsync(category);
        await _categoryRepo.SaveChangesAsync();

        return new CategoryDto
        {
            Id = category.Id,
            Name = category.Name,
            Description = category.Description,
            ProductCount = 0
        };
    }

    public async Task<CategoryDto> UpdateAsync(string id, UpdateCategoryDto dto)
    {
        var category = await _categoryRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Category with ID '{id}' was not found.");

        var name = dto.Name.Trim();
        var duplicateExists = await _categoryRepo.AllReadOnly()
            .AnyAsync(c => c.Id != id && c.Name.ToLower() == name.ToLower());

        if (duplicateExists)
        {
            throw new ConflictException($"Category '{name}' already exists.");
        }

        category.Name = name;
        category.Description = dto.Description.Trim();

        _categoryRepo.Update(category);
        await _categoryRepo.SaveChangesAsync();

        var productCount = await _productRepo.AllReadOnly()
            .CountAsync(p => p.CategoryId == id);

        return new CategoryDto
        {
            Id = category.Id,
            Name = category.Name,
            Description = category.Description,
            ProductCount = productCount
        };
    }

    public async Task DeleteAsync(string id)
    {
        var category = await _categoryRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Category with ID '{id}' was not found.");

        var hasProducts = await _productRepo.AllReadOnly()
            .AnyAsync(p => p.CategoryId == id);

        if (hasProducts)
        {
            throw new ConflictException(
                "Cannot delete a category that still has products assigned to it.");
        }

        _categoryRepo.Delete(category);
        await _categoryRepo.SaveChangesAsync();
    }
}