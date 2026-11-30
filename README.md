# Hotel Booking System

## Install

1. Install [MySQL Server](https://dev.mysql.com/downloads/mysql/). Use port 3306, set a root password, and start the MySQL service. Import the project schema into `hotel_management`. You can use [Mode.mwb](../Mode.mwb) with MySQL Workbench's Forward Engineer tool.
2. Install [Node.js LTS](https://nodejs.org/en/download/) with npm.
3. Install [JDK 25](https://www.oracle.com/java/technologies/downloads/#java25). Set `JAVA_HOME` to the JDK folder and add `%JAVA_HOME%\bin` to `Path`. Reopen PowerShell.

Maven downloads Java dependencies and builds the backend. It is separate from the JDK. The backend script downloads it automatically; no separate installation is needed.

## Run

A `.ps1` file is a PowerShell script. Run these commands in PowerShell from any folder. Replace the project path if needed.

Backend:

```powershell
& "CCINFOM_MP\hotel-booking-system\backend\backend.ps1"
```

Enter your MySQL root password when prompted. The first run downloads Maven and Java dependencies.

Frontend, in another terminal:

```powershell
npm --prefix "CCINFOM_MP\hotel-booking-system" install
npm --prefix "CCINFOM_MP\hotel-booking-system" run dev
```

Open http://127.0.0.1:3000. Keep MySQL and both terminals running. Press `Ctrl+C` to stop.

If PowerShell blocks the script, run this in the same terminal and try again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned
```
