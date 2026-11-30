package hotel;

public class BillController implements HttpHandler {
    private final BillingRepository repository;
    private final BillCreationService billCreation;

    public BillController(Database database) {
        this.repository = new BillingRepository(database);
        this.billCreation = new BillCreationService(database);
    }
}
