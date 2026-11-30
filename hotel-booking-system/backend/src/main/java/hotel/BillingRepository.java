package hotel;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class BillingRepository {
    private final SqlReader reader;

    public BillingRepository(Database database) {
        this.reader = new SqlReader(database);
    }

}
