namespace WestWorld.Core.Exceptions;

public abstract class AppException : Exception
{
    public int StatusCode { get; }
    public IEnumerable<string>? Errors { get; }

    protected AppException(string message, int statusCode, IEnumerable<string>? errors = null)
        : base(message)
    {
        StatusCode = statusCode;
        Errors = errors;
    }
}

public class BadRequestException(string message, IEnumerable<string>? errors = null)
    : AppException(message, 400, errors);

public class UnauthorizedException(string message)
    : AppException(message, 401);

public class ForbiddenException(string message)
    : AppException(message, 403);

public class NotFoundException(string message)
    : AppException(message, 404);

public class ConflictException(string message, IEnumerable<string>? errors = null)
    : AppException(message, 409, errors);