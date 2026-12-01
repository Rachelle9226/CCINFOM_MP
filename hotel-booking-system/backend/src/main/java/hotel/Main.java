package hotel;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;

public class Main {
    public static void main(String[] args) throws IOException {
        Database database = new DatabaseConfig().createDatabase();
        RoomRepository roomRepository = new RoomRepository(database);
        RoomController roomController = new RoomController(roomRepository, database);

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 8080), 0);
        server.createContext("/api/meta", new MetaController(database));
        server.createContext("/api/rooms", roomController);
        RecordsController recordsController = new RecordsController(database);
        server.createContext("/api/bookings", recordsController);
        server.createContext("/api/transactions/book-room", recordsController);
        RoomServiceController roomServiceController = new RoomServiceController(database);
        server.createContext("/api/room-services", roomServiceController);
        server.createContext("/api/transactions/cancel-room-service", roomServiceController);
        server.createContext("/api/transactions/room-services-by-room", roomServiceController);
        server.createContext("/api/bills", new BillController(database));
        server.createContext("/api/transactions/outstanding-bills", new PaymentController(database));
        server.createContext("/api/transactions/pay-bill", new PaymentController(database));
        server.createContext("/api/reports", new ReportController(database));
        server.start();
        System.out.println("Hotel backend listening on http://127.0.0.1:8080");
    }
}
