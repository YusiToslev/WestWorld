using Microsoft.EntityFrameworkCore;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Addresses;
using WestWorld.Core.Services.Interfaces;
using WestWorld.Data.Entities;
using WestWorld.Data.Repositories;

namespace WestWorld.Core.Services;

public class AddressService : IAddressService
{
    private readonly IRepository<Address> _addressRepo;
    private readonly IRepository<Order> _orderRepo;

    public AddressService(
        IRepository<Address> addressRepo,
        IRepository<Order> orderRepo)
    {
        _addressRepo = addressRepo;
        _orderRepo = orderRepo;
    }

    public async Task<IEnumerable<AddressDto>> GetUserAddressesAsync(string userId)
    {
        var orders = _orderRepo.AllReadOnly();

        return await _addressRepo.AllReadOnly()
            .Where(a => a.UserId == userId)
            .OrderBy(a => a.City)
            .ThenBy(a => a.Street)
            .Select(a => new AddressDto
            {
                Id = a.Id,
                Street = a.Street,
                City = a.City,
                PostalCode = a.PostalCode,
                PhoneNumber = a.PhoneNumber,
                IsUsedInOrders = orders.Any(o => o.ShippingAddressId == a.Id)
            })
            .ToListAsync();
    }

    public async Task<AddressDto> GetAddressByIdAsync(string userId, string addressId)
    {
        var address = await _addressRepo.GetByIdAsync(addressId)
            ?? throw new NotFoundException($"Address with ID '{addressId}' was not found.");

        if (address.UserId != userId)
        {
            throw new ForbiddenException("You do not have permission to access this address.");
        }

        var isUsedInOrders = await _orderRepo.AllReadOnly()
            .AnyAsync(o => o.ShippingAddressId == addressId);

        return MapToDto(address, isUsedInOrders);
    }

    public async Task<AddressDto> CreateAddressAsync(string userId, CreateAddressDto dto)
    {
        var address = new Address
        {
            UserId = userId,
            Street = dto.Street.Trim(),
            City = dto.City.Trim(),
            PostalCode = dto.PostalCode.Trim(),
            PhoneNumber = dto.PhoneNumber.Trim()
        };

        await _addressRepo.AddAsync(address);
        await _addressRepo.SaveChangesAsync();

        return MapToDto(address, isUsedInOrders: false);
    }

    public async Task<AddressDto> UpdateAddressAsync(
        string userId,
        string addressId,
        UpdateAddressDto dto)
    {
        var address = await _addressRepo.GetByIdAsync(addressId)
            ?? throw new NotFoundException($"Address with ID '{addressId}' was not found.");

        if (address.UserId != userId)
        {
            throw new ForbiddenException("You do not have permission to edit this address.");
        }

        address.Street = dto.Street.Trim();
        address.City = dto.City.Trim();
        address.PostalCode = dto.PostalCode.Trim();
        address.PhoneNumber = dto.PhoneNumber.Trim();

        _addressRepo.Update(address);
        await _addressRepo.SaveChangesAsync();

        var isUsedInOrders = await _orderRepo.AllReadOnly()
            .AnyAsync(o => o.ShippingAddressId == addressId);

        return MapToDto(address, isUsedInOrders);
    }

    public async Task DeleteAddressAsync(string userId, string addressId)
    {
        var address = await _addressRepo.GetByIdAsync(addressId)
            ?? throw new NotFoundException($"Address with ID '{addressId}' was not found.");

        if (address.UserId != userId)
        {
            throw new ForbiddenException("You do not have permission to delete this address.");
        }

        var isUsedInOrders = await _orderRepo.AllReadOnly()
            .AnyAsync(o => o.ShippingAddressId == addressId);

        if (isUsedInOrders)
        {
            throw new ConflictException(
                "Cannot delete an address that is linked to existing orders.");
        }

        _addressRepo.Delete(address);
        await _addressRepo.SaveChangesAsync();
    }

    private static AddressDto MapToDto(Address address, bool isUsedInOrders) => new()
    {
        Id = address.Id,
        Street = address.Street,
        City = address.City,
        PostalCode = address.PostalCode,
        PhoneNumber = address.PhoneNumber,
        IsUsedInOrders = isUsedInOrders
    };
}