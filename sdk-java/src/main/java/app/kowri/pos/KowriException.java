package app.kowri.pos;

public class KowriException extends Exception {
    private final String statusCode;

    public KowriException(String message, String statusCode) {
        super(message);
        this.statusCode = statusCode;
    }

    public String getStatusCode() {
        return statusCode;
    }
}
