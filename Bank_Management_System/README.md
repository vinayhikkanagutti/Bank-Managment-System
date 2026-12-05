# Bank Management System — College ABL Case Study

A full-stack **Bank Management System** powered by a modular **C HTTP server** using **file handling (`accounts.csv`, `transactions.csv`)** and an interactive **HTML/CSS/JavaScript** banking dashboard.

## Project Folder Structure

```text
Bank_Management_System/
├── frontend/
│   ├── index.html          # Responsive banking dashboard UI
│   ├── style.css           # Navy, blue & white styling
│   └── script.js           # Fetch API integration for all 10 modules
├── backend/
│   ├── main.c              # Cross-platform HTTP server & switch router
│   ├── account.h           # Structs, dynamic arrays, CSV & validation prototypes
│   ├── account.c           # Dynamic memory, CSV file handling, validation
│   ├── banking.h           # Banking system struct & 10 module prototypes
│   └── banking.c           # Modular banking operations & JSON responses
├── data/
│   ├── accounts.csv        # Persistent customer accounts
│   └── transactions.csv    # Persistent deposit/withdraw/transfer logs
├── README.md
└── start.bat               # Windows one-click compile & run script
```

## C Programming Concepts Used

- **Structures (`struct`)**: `Account`, `Transaction`, `AccountStore`, `TransactionStore`, `BankSystem`, `BankingResponse`
- **Dynamic Memory Allocation**: `malloc`, `realloc`, `free` for expandable account and transaction stores
- **Pointers**: Function parameters passing `BankSystem *`, `Account *`, `double *`, and string buffers
- **Arrays & Loops**: Iterating dynamic arrays, parsing CSV lines, filtering search queries
- **Switch Statements**: HTTP endpoint dispatch (`HttpRoute`) and HTTP status mapping
- **File Handling**: `fopen`, `fgets`, `fprintf`, `fputs`, `fclose` for CSV persistence

## Running on Windows with VS Code

### 1. Install GCC (MinGW-w64)
1. Install **MSYS2** from `https://www.msys2.org/` (or MinGW-w64 via WinGet: `winget install -e --id BrechtSanders.WinLibs.POSIX.UCRT`).
2. Open the MSYS2 UCRT64 terminal and run:
   ```bash
   pacman -S --needed base-devel mingw-w64-ucrt-x86_64-gcc
   ```
3. Add `C:\msys64\ucrt64\bin` (or your WinLibs `bin` folder) to your Windows **System Environment Variables -> PATH**.
4. Verify in VS Code Terminal:
   ```powershell
   gcc --version
   ```

### 2. Compile & Run (Option A: One-Click `start.bat`)
Double-click `start.bat` or run in VS Code terminal inside `Bank_Management_System`:
```powershell
.\start.bat
```

### 3. Compile & Run Manually in VS Code Terminal (Option B)
```powershell
cd Bank_Management_System
gcc -Wall -Wextra -std=c11 backend/main.c backend/account.c backend/banking.c -o backend/bank_server.exe -lws2_32
.\backend\bank_server.exe --port 8080 --data-dir data --frontend-dir frontend
```

### 4. Open Frontend in Browser
- Open `http://localhost:8080/` in Chrome/Edge (served directly by the C backend), **or** open `frontend/index.html` using VS Code **Live Server** (CORS is enabled in `main.c`).

### 5. Linux / macOS Compilation
```bash
cd Bank_Management_System
gcc -Wall -Wextra -std=c11 backend/main.c backend/account.c backend/banking.c -o backend/bank_server
./backend/bank_server --port 8080 --data-dir data --frontend-dir frontend
```

## HTTP API Endpoints

| Method | Endpoint | C Function | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/stats` | `getDashboardStats()` | Dashboard summary metrics |
| `GET` | `/api/accounts` | `displayAccounts()` | List & filter all accounts |
| `GET` | `/api/accounts/next-number` | `getNextAccountNumber()` | Generate unique account number |
| `POST` | `/api/accounts` | `createAccount()` | Create new customer account |
| `GET` | `/api/accounts/:id` | `searchAccount()` | Search full account & recent activity |
| `GET` | `/api/accounts/:id/balance` | `checkBalance()` | Balance enquiry |
| `PUT` | `/api/accounts/:id` | `updateAccount()` | Update customer information |
| `DELETE` | `/api/accounts/:id` | `deleteAccount()` | Validate & delete account |
| `POST` | `/api/deposit` | `depositMoney()` | Deposit funds & log transaction |
| `POST` | `/api/withdraw` | `withdrawMoney()` | Validate balance & withdraw |
| `POST` | `/api/transfer` | `transferMoney()` | Transfer funds between two accounts |
| `GET` | `/api/transactions` | `transactionHistory()` | Filter & view transaction ledger |

## Testing Checklist

1. **Create Account**: Create a new Savings or Current account; confirm a unique 10-digit account number is assigned and saved in `data/accounts.csv`.
2. **Deposit Money**: Deposit `2500.00` into `1001001001`; verify balance increases and a `DEPOSIT` entry appears in `data/transactions.csv`.
3. **Withdraw Money**: Attempt to withdraw more than available balance (e.g. `9999999`) to verify rejection; then withdraw `500` and verify balance update.
4. **Balance Enquiry & Search**: Query `1001001002` to view full customer metadata and balance.
5. **Money Transfer**: Attempt transfer from `1001001001` to `1001001001` (same account) to verify rejection; then transfer `1000` from `1001001002` to `1001001003`.
6. **Update & Delete**: Edit customer phone/address on a test account, verify in **All Accounts**, then delete the test account.
