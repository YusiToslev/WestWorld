using WestWorld.Core.Models.Addresses;

namespace WestWorld.Core.Services.Interfaces;

public interface IAddressService
{
    Task<IEnumerable<AddressDto>> GetUserAddressesAsync(string userId);
    Task<AddressDto> GetAddressByIdAsync(string userId, string addressId);
    Task<AddressDto> CreateAddressAsync(string userId, CreateAddressDto dto);
    Task<AddressDto> UpdateAddressAsync(string userId, string addressId, UpdateAddressDto dto);
    Task DeleteAddressAsync(string userId, string addressId);
}