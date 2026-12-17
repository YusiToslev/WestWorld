namespace WestWorld.Core.Models.Addresses;

public class AddressDto
{
    public string Id { get; set; } = string.Empty;
    public string Street { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string PostalCode { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public bool IsUsedInOrders { get; set; }
}