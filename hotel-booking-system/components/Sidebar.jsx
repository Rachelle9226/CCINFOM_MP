// the tabs tell App which section to display
export default function Sidebar({ activeTab, onSelect }) {
  return (
    <header className="topbar" aria-label="Main Navigation">
      <nav className="sidebar-nav" role="tablist" aria-label="Workspace sections" aria-orientation="horizontal">
        <button
          type="button"
          className={activeTab === 'room-inventory' ? 'nav-tab active' : 'nav-tab'}
          role="tab"
          aria-selected={activeTab === 'room-inventory'}
          data-tab="room-inventory"
          onClick={() => onSelect('room-inventory')}
        >
          Room Inventory
        </button>
        <button
          type="button"
          className={activeTab === 'room-service' ? 'nav-tab active' : 'nav-tab'}
          role="tab"
          aria-selected={activeTab === 'room-service'}
          data-tab="room-service"
          onClick={() => onSelect('room-service')}
        >
          Room Service
        </button>
        <button
          type="button"
          className={activeTab === 'booking-record' ? 'nav-tab active' : 'nav-tab'}
          role="tab"
          aria-selected={activeTab === 'booking-record'}
          data-tab="booking-record"
          onClick={() => onSelect('booking-record')}
        >
          Booking Record
        </button>
        <button
          type="button"
          className={activeTab === 'guest-billing' ? 'nav-tab active' : 'nav-tab'}
          role="tab"
          aria-selected={activeTab === 'guest-billing'}
          data-tab="guest-billing"
          onClick={() => onSelect('guest-billing')}
        >
          Guest Billing
        </button>
        <button
          type="button"
          className={activeTab === 'report-generation' ? 'nav-tab active' : 'nav-tab'}
          role="tab"
          aria-selected={activeTab === 'report-generation'}
          data-tab="report-generation"
          onClick={() => onSelect('report-generation')}
        >
          Report Generation
        </button>
        <button
          type="button"
          className={activeTab === 'update' ? 'nav-tab active' : 'nav-tab'}
          role="tab"
          aria-selected={activeTab === 'update'}
          data-tab="update"
          onClick={() => onSelect('update')}
        >
          Transactions
        </button>
      </nav>
      <span id="connection-status" role="status">Checking Database...</span>
    </header>
  );
}
