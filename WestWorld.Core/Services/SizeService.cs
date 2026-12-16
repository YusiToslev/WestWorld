using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Sizes;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class SizeService : ISizeService
{
    private readonly IRepository<Size> _sizeRepo;
    private readonly IRepository<ProductVariant> _variantRepo;

    public SizeService(
        IRepository<Size> sizeRepo,
        IRepository<ProductVariant> variantRepo)
    {
        _sizeRepo = sizeRepo;
        _variantRepo = variantRepo;
    }

    public async Task<IEnumerable<SizeDto>> GetAllAsync()
    {
        var variants = _variantRepo.AllReadOnly();

        return await _sizeRepo.AllReadOnly()
            .OrderBy(s => s.Name)
            .Select(s => new SizeDto
            {
                Id = s.Id,
                Name = s.Name,
                VariantCount = variants.Count(v => v.SizeId == s.Id)
            })
            .ToListAsync();
    }

    public async Task<SizeDto> GetByIdAsync(string id)
    {
        var size = await _sizeRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Size with ID '{id}' was not found.");

        var variantCount = await _variantRepo.AllReadOnly()
            .CountAsync(v => v.SizeId == id);

        return new SizeDto
        {
            Id = size.Id,
            Name = size.Name,
            VariantCount = variantCount
        };
    }

    public async Task<SizeDto> CreateAsync(CreateSizeDto dto)
    {
        var name = dto.Name.Trim();
        var exists = await _sizeRepo.AllReadOnly()
            .AnyAsync(s => s.Name.ToLower() == name.ToLower());

        if (exists)
        {
            throw new ConflictException($"Size '{name}' already exists.");
        }

        var size = new Size { Name = name };

        await _sizeRepo.AddAsync(size);
        await _sizeRepo.SaveChangesAsync();

        return new SizeDto
        {
            Id = size.Id,
            Name = size.Name,
            VariantCount = 0
        };
    }

    public async Task<SizeDto> UpdateAsync(string id, UpdateSizeDto dto)
    {
        var size = await _sizeRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Size with ID '{id}' was not found.");

        var name = dto.Name.Trim();
        var duplicateExists = await _sizeRepo.AllReadOnly()
            .AnyAsync(s => s.Id != id && s.Name.ToLower() == name.ToLower());

        if (duplicateExists)
        {
            throw new ConflictException($"Size '{name}' already exists.");
        }

        size.Name = name;

        _sizeRepo.Update(size);
        await _sizeRepo.SaveChangesAsync();

        var variantCount = await _variantRepo.AllReadOnly()
            .CountAsync(v => v.SizeId == id);

        return new SizeDto
        {
            Id = size.Id,
            Name = size.Name,
            VariantCount = variantCount
        };
    }

    public async Task DeleteAsync(string id)
    {
        var size = await _sizeRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Size with ID '{id}' was not found.");

        var isInUse = await _variantRepo.AllReadOnly()
            .AnyAsync(v => v.SizeId == id);

        if (isInUse)
        {
            throw new ConflictException(
                "Cannot delete a size that is currently used by product variants.");
        }

        _sizeRepo.Delete(size);
        await _sizeRepo.SaveChangesAsync();
    }
}