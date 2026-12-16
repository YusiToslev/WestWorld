using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using WestWorld.Core.Models.Colors;
using WestWorld.Core.Services.Interfaces;

namespace WestWorld.WebAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ColorsController : ControllerBase
{
    private readonly IColorService _colorService;

    public ColorsController(IColorService colorService)
    {
        _colorService = colorService;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ColorDto>>> GetAll()
    {
        var colors = await _colorService.GetAllAsync();
        return Ok(colors);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ColorDto>> GetById(string id)
    {
        var color = await _colorService.GetByIdAsync(id);
        return Ok(color);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPost]
    public async Task<ActionResult<ColorDto>> Create([FromBody] CreateColorDto dto)
    {
        var created = await _colorService.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpPut("{id}")]
    public async Task<ActionResult<ColorDto>> Update(string id, [FromBody] UpdateColorDto dto)
    {
        var updated = await _colorService.UpdateAsync(id, dto);
        return Ok(updated);
    }

    [Authorize(Roles = "Administrator,Employee")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        await _colorService.DeleteAsync(id);
        return NoContent();
    }
}