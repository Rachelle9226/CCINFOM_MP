package hotel;

public class PaymentController implements HttpHandler {
    private final BillingRepository billingRepository;
    private final BillingService billingService;

    public PaymentController(Database database) {
        this.billingRepository = new BillingRepository(database);
        this.billingService = new BillingService(database);
    }
}
