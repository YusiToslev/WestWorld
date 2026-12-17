using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Exceptions;
using WestWorld.Core.Models.Common;
using WestWorld.Core.Models.Orders;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpPost]
    public async Task<ActionResult<OrderDetailDto>> PlaceOrder([FromBody] CreateOrderDto dto)
    {
        var userId = GetCurrentUserId();
        var createdOrder = await _orderService.PlaceOrderAsync(userId, dto);
        return CreatedAtAction(nameof(GetOrderById), new { id = createdOrder.Id }, createdOrder);
    }

    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<OrderSummaryDto>>> GetMyOrders()
    {
        var userId = GetCurrentUserId();
        var orders = await _orderService.GetMyOrdersAsync(userId);
        return Ok(orders);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<OrderDetailDto>> GetOrderById(string id)
    {
        var userId = GetCurrentUserId();
        var isStaffOrAdmin = User.IsInRole("Administrator") || User.IsInRole("Employee");
        var order = await _orderService.GetOrderByIdAsync(id, userId, isStaffOrAdmin);
        return Ok(order);
    }

    [HttpPut("{id}/cancel")]
    public async Task<ActionResult<OrderDetailDto>> CancelMyOrder(string id)
    {
        var userId = GetCurrentUserId();
        var cancelledOrder = await _orderService.CancelMyOrderAsync(id, userId);
        return Ok(cancelledOrder);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpGet]
    public async Task<ActionResult<PagedResultDto<OrderSummaryDto>>> GetAllOrders(
        [FromQuery] OrderFilterDto filter)
    {
        var orders = await _orderService.GetAllOrdersAsync(filter);
        return Ok(orders);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPut("{id}/status")]
    public async Task<ActionResult<OrderDetailDto>> UpdateOrderStatus(
        string id,
        [FromBody] UpdateOrderStatusDto dto)
    {
        var updatedOrder = await _orderService.UpdateOrderStatusAsync(id, dto);
        return Ok(updatedOrder);
    }

    [Authorize(Roles = "Administrator")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteOrder(string id)
    {
        await _orderService.DeleteOrderAsync(id);
        return NoContent();
    }

    private string GetCurrentUserId()
    {
        return User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new UnauthorizedException("User is not authenticated.");
    }
}