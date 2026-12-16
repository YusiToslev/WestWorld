using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Colors;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class ColorService : IColorService
{
    private readonly IRepository<Color> _colorRepo;
    private readonly IRepository<ProductVariant> _variantRepo;

    public ColorService(
        IRepository<Color> colorRepo,
        IRepository<ProductVariant> variantRepo)
    {
        _colorRepo = colorRepo;
        _variantRepo = variantRepo;
    }

    public async Task<IEnumerable<ColorDto>> GetAllAsync()
    {
        var variants = _variantRepo.AllReadOnly();

        return await _colorRepo.AllReadOnly()
            .OrderBy(c => c.Name)
            .Select(c => new ColorDto
            {
                Id = c.Id,
                Name = c.Name,
                HexCode = c.HexCode,
                VariantCount = variants.Count(v => v.ColorId == c.Id)
            })
            .ToListAsync();
    }

    public async Task<ColorDto> GetByIdAsync(string id)
    {
        var color = await _colorRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Color with ID '{id}' was not found.");

        var variantCount = await _variantRepo.AllReadOnly()
            .CountAsync(v => v.ColorId == id);

        return new ColorDto
        {
            Id = color.Id,
            Name = color.Name,
            HexCode = color.HexCode,
            VariantCount = variantCount
        };
    }

    public async Task<ColorDto> CreateAsync(CreateColorDto dto)
    {
        var name = dto.Name.Trim();
        var exists = await _colorRepo.AllReadOnly()
            .AnyAsync(c => c.Name.ToLower() == name.ToLower());

        if (exists)
        {
            throw new ConflictException($"Color '{name}' already exists.");
        }

        var color = new Color
        {
            Name = name,
            HexCode = dto.HexCode.Trim().ToUpperInvariant()
        };

        await _colorRepo.AddAsync(color);
        await _colorRepo.SaveChangesAsync();

        return new ColorDto
        {
            Id = color.Id,
            Name = color.Name,
            HexCode = color.HexCode,
            VariantCount = 0
        };
    }

    public async Task<ColorDto> UpdateAsync(string id, UpdateColorDto dto)
    {
        var color = await _colorRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Color with ID '{id}' was not found.");

        var name = dto.Name.Trim();
        var duplicateExists = await _colorRepo.AllReadOnly()
            .AnyAsync(c => c.Id != id && c.Name.ToLower() == name.ToLower());

        if (duplicateExists)
        {
            throw new ConflictException($"Color '{name}' already exists.");
        }

        color.Name = name;
        color.HexCode = dto.HexCode.Trim().ToUpperInvariant();

        _colorRepo.Update(color);
        await _colorRepo.SaveChangesAsync();

        var variantCount = await _variantRepo.AllReadOnly()
            .CountAsync(v => v.ColorId == id);

        return new ColorDto
        {
            Id = color.Id,
            Name = color.Name,
            HexCode = color.HexCode,
            VariantCount = variantCount
        };
    }

    public async Task DeleteAsync(string id)
    {
        var color = await _colorRepo.GetByIdAsync(id)
            ?? throw new NotFoundException($"Color with ID '{id}' was not found.");

        var isInUse = await _variantRepo.AllReadOnly()
            .AnyAsync(v => v.ColorId == id);

        if (isInUse)
        {
            throw new ConflictException(
                "Cannot delete a color that is currently used by product variants.");
        }

        _colorRepo.Delete(color);
        await _colorRepo.SaveChangesAsync();
    }
}