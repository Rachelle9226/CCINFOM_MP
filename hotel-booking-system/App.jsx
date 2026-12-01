import { useEffect, useState } from 'react';
import { activateTab, initApp } from './script.js';
import { cleanupReports } from './reports.js';
import Sidebar from './components/Sidebar.jsx';
import RoomInventory from './components/RoomInventory.jsx';
import RoomService from './components/RoomService.jsx';
import BookingRecord from './components/BookingRecord.jsx';
import GuestBilling from './components/GuestBilling.jsx';
import ReportGeneration from './components/ReportGeneration.jsx';
import Transactions from './components/Transactions.jsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('room-inventory');

  // load the initial data once the controls are on screen
  useEffect(() => {
    initApp();
    return cleanupReports;
  }, []);

  // change the visible tab and refresh its records
  function selectTab(tab) {
    setActiveTab(tab);
    activateTab(tab);
  }

  return (
    <div className="app-layout flex min-h-screen flex-col">
      <Sidebar activeTab={activeTab} onSelect={selectTab} />
      <main className="main-content min-w-0">
        <section
          id="tab-room-inventory"
          className={activeTab === 'room-inventory' ? 'tab-panel active' : 'tab-panel'}
          role="tabpanel"
        >
          <RoomInventory />
        </section>
        <section
          id="tab-room-service"
          className={activeTab === 'room-service' ? 'tab-panel active' : 'tab-panel'}
          role="tabpanel"
        >
          <RoomService />
        </section>
        <section
          id="tab-booking-record"
          className={activeTab === 'booking-record' ? 'tab-panel active' : 'tab-panel'}
          role="tabpanel"
        >
          <BookingRecord />
        </section>
        <section
          id="tab-guest-billing"
          className={activeTab === 'guest-billing' ? 'tab-panel active' : 'tab-panel'}
          role="tabpanel"
        >
          <GuestBilling />
        </section>
        <section
          id="tab-report-generation"
          className={activeTab === 'report-generation' ? 'tab-panel active' : 'tab-panel'}
          role="tabpanel"
        >
          <ReportGeneration />
        </section>
        <section
          id="tab-update"
          className={activeTab === 'update' ? 'tab-panel active' : 'tab-panel'}
          role="tabpanel"
        >
          <Transactions />
        </section>
      </main>
    </div>
  );
}
