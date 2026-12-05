#include "banking.h"

#include <ctype.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ---------------- JSON Helper Utilities ---------------- */

static void appendJsonEscaped(char *dest, size_t destSize, size_t *offset, const char *src) {
    const char *p = src ? src : "";
    if (*offset >= destSize - 2) {
        return;
    }
    dest[(*offset)++] = '"';
    while (*p != '\0' && *offset < destSize - 4) {
        unsigned char c = (unsigned char)*p;
        if (c == '"' || c == '\\') {
            dest[(*offset)++] = '\\';
            dest[(*offset)++] = (char)c;
        } else if (c == '\n') {
            dest[(*offset)++] = '\\';
            dest[(*offset)++] = 'n';
        } else if (c == '\r') {
            dest[(*offset)++] = '\\';
            dest[(*offset)++] = 'r';
        } else if (c == '\t') {
            dest[(*offset)++] = '\\';
            dest[(*offset)++] = 't';
        } else if (c >= 32) {
            dest[(*offset)++] = (char)c;
        }
        p++;
    }
    if (*offset < destSize - 1) {
        dest[(*offset)++] = '"';
    }
    dest[*offset] = '\0';
}

static void appendFmt(char *dest, size_t destSize, size_t *offset, const char *fmt, ...) {
    va_list args;
    int written;
    if (*offset >= destSize) {
        return;
    }
    va_start(args, fmt);
    written = vsnprintf(dest + *offset, destSize - *offset, fmt, args);
    va_end(args);
    if (written > 0) {
        size_t adv = (size_t)written;
        if (*offset + adv >= destSize) {
            *offset = destSize - 1;
        } else {
            *offset += adv;
        }
    }
}

/* Lightweight JSON key extractor for flat JSON request payloads */
static const char *findJsonValueStart(const char *json, const char *key) {
    char pattern[128];
    const char *pos;
    if (!json || !key) {
        return NULL;
    }
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    pos = json;
    while ((pos = strstr(pos, pattern)) != NULL) {
        const char *afterKey = pos + strlen(pattern);
        while (*afterKey && isspace((unsigned char)*afterKey)) {
            afterKey++;
        }
        if (*afterKey == ':') {
            afterKey++;
            while (*afterKey && isspace((unsigned char)*afterKey)) {
                afterKey++;
            }
            return afterKey;
        }
        pos = afterKey;
    }
    return NULL;
}

static int jsonGetString(const char *json, const char *key, char *out, size_t outSize) {
    const char *val = findJsonValueStart(json, key);
    size_t idx = 0;
    if (!val || *val != '"') {
        if (outSize > 0) {
            out[0] = '\0';
        }
        return 0;
    }
    val++;
    while (*val != '\0' && *val != '"' && idx + 1 < outSize) {
        if (*val == '\\' && *(val + 1) != '\0') {
            val++;
            if (*val == 'n') {
                out[idx++] = ' ';
            } else if (*val == 'r' || *val == 't') {
                out[idx++] = ' ';
            } else {
                out[idx++] = *val;
            }
            val++;
            continue;
        }
        out[idx++] = *val;
        val++;
    }
    out[idx] = '\0';
    return 1;
}

static int jsonGetDouble(const char *json, const char *key, double *outVal) {
    const char *val = findJsonValueStart(json, key);
    char *endPtr = NULL;
    double parsed;
    if (!val) {
        return 0;
    }
    if (*val == '"') {
        val++;
    }
    parsed = strtod(val, &endPtr);
    if (endPtr == val) {
        return 0;
    }
    *outVal = parsed;
    return 1;
}

static int jsonGetLongLong(const char *json, const char *key, long long *outVal) {
    const char *val = findJsonValueStart(json, key);
    char *endPtr = NULL;
    long long parsed;
    if (!val) {
        return 0;
    }
    if (*val == '"') {
        val++;
    }
    parsed = strtoll(val, &endPtr, 10);
    if (endPtr == val) {
        return 0;
    }
    *outVal = parsed;
    return 1;
}

static int jsonGetInt(const char *json, const char *key, int *outVal) {
    long long tmp = 0;
    if (!jsonGetLongLong(json, key, &tmp)) {
        return 0;
    }
    *outVal = (int)tmp;
    return 1;
}

static void setErrorResponse(BankingResponse *res, int statusCode, const char *message) {
    size_t off = 0;
    res->statusCode = statusCode;
    res->success = 0;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "{\"success\":false,\"error\":");
    appendJsonEscaped(res->jsonBody, sizeof(res->jsonBody), &off, message);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

static void appendAccountJson(char *buf, size_t bufSize, size_t *off, const Account *a) {
    appendFmt(buf, bufSize, off, "{\"accountNumber\":%lld,\"name\":", a->accountNumber);
    appendJsonEscaped(buf, bufSize, off, a->name);
    appendFmt(buf, bufSize, off, ",\"age\":%d,\"phone\":", a->age);
    appendJsonEscaped(buf, bufSize, off, a->phone);
    appendFmt(buf, bufSize, off, ",\"address\":");
    appendJsonEscaped(buf, bufSize, off, a->address);
    appendFmt(buf, bufSize, off, ",\"accountType\":");
    appendJsonEscaped(buf, bufSize, off, a->accountType);
    appendFmt(buf, bufSize, off, ",\"balance\":%.2f,\"createdAt\":", a->balance);
    appendJsonEscaped(buf, bufSize, off, a->createdAt);
    appendFmt(buf, bufSize, off, "}");
}

static void appendTransactionJson(char *buf, size_t bufSize, size_t *off, const Transaction *t) {
    appendFmt(buf, bufSize, off, "{\"transactionId\":");
    appendJsonEscaped(buf, bufSize, off, t->transactionId);
    appendFmt(buf, bufSize, off, ",\"accountNumber\":%lld,\"targetAccountNumber\":%lld,\"type\":",
              t->accountNumber, t->targetAccountNumber);
    appendJsonEscaped(buf, bufSize, off, t->type);
    appendFmt(buf, bufSize, off, ",\"amount\":%.2f,\"balanceAfter\":%.2f,\"timestamp\":",
              t->amount, t->balanceAfter);
    appendJsonEscaped(buf, bufSize, off, t->timestamp);
    appendFmt(buf, bufSize, off, ",\"note\":");
    appendJsonEscaped(buf, bufSize, off, t->note);
    appendFmt(buf, bufSize, off, "}");
}

static int strContainsCaseInsensitive(const char *haystack, const char *needle) {
    size_t needleLen;
    if (!needle || *needle == '\0') {
        return 1;
    }
    if (!haystack) {
        return 0;
    }
    needleLen = strlen(needle);
    for (; *haystack != '\0'; haystack++) {
        size_t i = 0;
        while (i < needleLen && haystack[i] != '\0' &&
               tolower((unsigned char)haystack[i]) == tolower((unsigned char)needle[i])) {
            i++;
        }
        if (i == needleLen) {
            return 1;
        }
    }
    return 0;
}

static void recordTransaction(
    BankSystem *bank,
    long long accountNumber,
    long long targetAccountNumber,
    const char *type,
    double amount,
    double balanceAfter,
    const char *note
) {
    Transaction txn;
    memset(&txn, 0, sizeof(Transaction));
    generateTransactionId(&bank->transactions, txn.transactionId, sizeof(txn.transactionId));
    txn.accountNumber = accountNumber;
    txn.targetAccountNumber = targetAccountNumber;
    snprintf(txn.type, sizeof(txn.type), "%s", type);
    txn.amount = amount;
    txn.balanceAfter = balanceAfter;
    getCurrentTimestamp(txn.timestamp, sizeof(txn.timestamp));
    snprintf(txn.note, sizeof(txn.note), "%s", note ? note : "");
    addTransactionToStore(&bank->transactions, &txn);
    saveTransactionsToFile(&bank->transactions, bank->transactionsFile);
}

/* ---------------- System Lifecycle ---------------- */

int initBankSystem(BankSystem *bank, const char *dataDir) {
    initAccountStore(&bank->accounts);
    initTransactionStore(&bank->transactions);

    snprintf(bank->accountsFile, sizeof(bank->accountsFile), "%s/accounts.csv", dataDir);
    snprintf(bank->transactionsFile, sizeof(bank->transactionsFile), "%s/transactions.csv", dataDir);

    if (!loadAccountsFromFile(&bank->accounts, bank->accountsFile)) {
        return 0;
    }
    if (!loadTransactionsFromFile(&bank->transactions, bank->transactionsFile)) {
        return 0;
    }
    return 1;
}

void shutdownBankSystem(BankSystem *bank) {
    freeAccountStore(&bank->accounts);
    freeTransactionStore(&bank->transactions);
}

/* ---------------- 10 Core Banking Operations ---------------- */

/* 1. Account Creation */
void createAccount(BankSystem *bank, const char *requestBody, BankingResponse *res) {
    Account acc;
    char errorMsg[256];
    long long requestedAccNo = 0;
    double initialDeposit = 0.0;
    size_t off = 0;

    memset(&acc, 0, sizeof(Account));
    jsonGetString(requestBody, "name", acc.name, sizeof(acc.name));
    jsonGetInt(requestBody, "age", &acc.age);
    jsonGetString(requestBody, "phone", acc.phone, sizeof(acc.phone));
    jsonGetString(requestBody, "address", acc.address, sizeof(acc.address));
    jsonGetString(requestBody, "accountType", acc.accountType, sizeof(acc.accountType));
    jsonGetDouble(requestBody, "initialDeposit", &initialDeposit);
    jsonGetLongLong(requestBody, "accountNumber", &requestedAccNo);

    if (!validateCustomerInput(acc.name, acc.age, acc.phone, acc.address, acc.accountType, errorMsg, sizeof(errorMsg))) {
        setErrorResponse(res, 400, errorMsg);
        return;
    }

    if (initialDeposit < 0.0) {
        setErrorResponse(res, 400, "Initial deposit cannot be negative.");
        return;
    }

    if (requestedAccNo > 0) {
        if (findAccountByNumberConst(&bank->accounts, requestedAccNo) != NULL) {
            setErrorResponse(res, 409, "Account number already exists. Please generate a unique number.");
            return;
        }
        acc.accountNumber = requestedAccNo;
    } else {
        acc.accountNumber = generateUniqueAccountNumber(&bank->accounts);
    }

    acc.balance = initialDeposit;
    getCurrentTimestamp(acc.createdAt, sizeof(acc.createdAt));

    if (!addAccountToStore(&bank->accounts, &acc)) {
        setErrorResponse(res, 500, "Memory allocation failed while creating account.");
        return;
    }

    if (!saveAccountsToFile(&bank->accounts, bank->accountsFile)) {
        setErrorResponse(res, 500, "Failed to persist account record to CSV file.");
        return;
    }

    if (initialDeposit > 0.0) {
        recordTransaction(
            bank,
            acc.accountNumber,
            0,
            "DEPOSIT",
            initialDeposit,
            acc.balance,
            "Initial account opening deposit"
        );
    }

    res->statusCode = 201;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"message\":\"Account created successfully.\",\"account\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, &acc);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 2. Deposit Money */
void depositMoney(BankSystem *bank, const char *requestBody, BankingResponse *res) {
    long long accountNumber = 0;
    double amount = 0.0;
    char note[MAX_NOTE_LEN];
    Account *acc;
    size_t off = 0;

    note[0] = '\0';
    if (!jsonGetLongLong(requestBody, "accountNumber", &accountNumber) || accountNumber <= 0) {
        setErrorResponse(res, 400, "Please enter a valid account number.");
        return;
    }
    if (!jsonGetDouble(requestBody, "amount", &amount) || amount <= 0.0) {
        setErrorResponse(res, 400, "Deposit amount must be greater than zero.");
        return;
    }
    jsonGetString(requestBody, "note", note, sizeof(note));
    if (note[0] == '\0') {
        snprintf(note, sizeof(note), "Cash/Counter deposit");
    }

    acc = findAccountByNumber(&bank->accounts, accountNumber);
    if (!acc) {
        setErrorResponse(res, 404, "Account not found. Please verify the account number.");
        return;
    }

    acc->balance += amount;
    if (!saveAccountsToFile(&bank->accounts, bank->accountsFile)) {
        setErrorResponse(res, 500, "Failed to save updated balance.");
        return;
    }

    recordTransaction(bank, acc->accountNumber, 0, "DEPOSIT", amount, acc->balance, note);

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"message\":\"Deposit completed successfully.\",\"account\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, acc);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 3. Withdraw Money */
void withdrawMoney(BankSystem *bank, const char *requestBody, BankingResponse *res) {
    long long accountNumber = 0;
    double amount = 0.0;
    char note[MAX_NOTE_LEN];
    Account *acc;
    size_t off = 0;

    note[0] = '\0';
    if (!jsonGetLongLong(requestBody, "accountNumber", &accountNumber) || accountNumber <= 0) {
        setErrorResponse(res, 400, "Please enter a valid account number.");
        return;
    }
    if (!jsonGetDouble(requestBody, "amount", &amount) || amount <= 0.0) {
        setErrorResponse(res, 400, "Withdrawal amount must be greater than zero.");
        return;
    }
    jsonGetString(requestBody, "note", note, sizeof(note));
    if (note[0] == '\0') {
        snprintf(note, sizeof(note), "Cash withdrawal");
    }

    acc = findAccountByNumber(&bank->accounts, accountNumber);
    if (!acc) {
        setErrorResponse(res, 404, "Account not found. Please verify the account number.");
        return;
    }

    if (amount > acc->balance) {
        char msg[160];
        snprintf(msg, sizeof(msg), "Insufficient balance. Available balance is %.2f.", acc->balance);
        setErrorResponse(res, 400, msg);
        return;
    }

    acc->balance -= amount;
    if (!saveAccountsToFile(&bank->accounts, bank->accountsFile)) {
        setErrorResponse(res, 500, "Failed to save updated balance.");
        return;
    }

    recordTransaction(bank, acc->accountNumber, 0, "WITHDRAW", amount, acc->balance, note);

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"message\":\"Withdrawal completed successfully.\",\"account\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, acc);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 4. Balance Enquiry */
void checkBalance(const BankSystem *bank, long long accountNumber, BankingResponse *res) {
    const Account *acc = findAccountByNumberConst(&bank->accounts, accountNumber);
    size_t off = 0;

    if (!acc) {
        setErrorResponse(res, 404, "Account not found for balance enquiry.");
        return;
    }

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"accountNumber\":%lld,\"name\":", acc->accountNumber);
    appendJsonEscaped(res->jsonBody, sizeof(res->jsonBody), &off, acc->name);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",\"accountType\":");
    appendJsonEscaped(res->jsonBody, sizeof(res->jsonBody), &off, acc->accountType);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",\"balance\":%.2f,\"account\":", acc->balance);
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, acc);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 5. Search Account */
void searchAccount(const BankSystem *bank, long long accountNumber, BankingResponse *res) {
    const Account *acc = findAccountByNumberConst(&bank->accounts, accountNumber);
    size_t off = 0;
    size_t i;
    int first = 1;

    if (!acc) {
        setErrorResponse(res, 404, "No account found matching that account number.");
        return;
    }

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "{\"success\":true,\"account\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, acc);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",\"recentTransactions\":[");

    for (i = bank->transactions.count; i > 0; i--) {
        const Transaction *t = &bank->transactions.items[i - 1];
        if (t->accountNumber == accountNumber || t->targetAccountNumber == accountNumber) {
            if (!first) {
                appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",");
            }
            appendTransactionJson(res->jsonBody, sizeof(res->jsonBody), &off, t);
            first = 0;
        }
    }
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "]}");
}

/* 6. Money Transfer */
void transferMoney(BankSystem *bank, const char *requestBody, BankingResponse *res) {
    long long senderAccNo = 0;
    long long receiverAccNo = 0;
    double amount = 0.0;
    char note[MAX_NOTE_LEN];
    Account *sender;
    Account *receiver;
    size_t off = 0;

    note[0] = '\0';
    if (!jsonGetLongLong(requestBody, "senderAccountNumber", &senderAccNo) || senderAccNo <= 0) {
        setErrorResponse(res, 400, "Please enter a valid sender account number.");
        return;
    }
    if (!jsonGetLongLong(requestBody, "receiverAccountNumber", &receiverAccNo) || receiverAccNo <= 0) {
        setErrorResponse(res, 400, "Please enter a valid receiver account number.");
        return;
    }
    if (senderAccNo == receiverAccNo) {
        setErrorResponse(res, 400, "Sender and receiver account numbers cannot be the same.");
        return;
    }
    if (!jsonGetDouble(requestBody, "amount", &amount) || amount <= 0.0) {
        setErrorResponse(res, 400, "Transfer amount must be greater than zero.");
        return;
    }

    jsonGetString(requestBody, "note", note, sizeof(note));

    sender = findAccountByNumber(&bank->accounts, senderAccNo);
    if (!sender) {
        setErrorResponse(res, 404, "Sender account not found.");
        return;
    }
    receiver = findAccountByNumber(&bank->accounts, receiverAccNo);
    if (!receiver) {
        setErrorResponse(res, 404, "Receiver account not found.");
        return;
    }

    if (amount > sender->balance) {
        char msg[160];
        snprintf(msg, sizeof(msg), "Insufficient sender balance. Available balance is %.2f.", sender->balance);
        setErrorResponse(res, 400, msg);
        return;
    }

    sender->balance -= amount;
    receiver->balance += amount;

    if (!saveAccountsToFile(&bank->accounts, bank->accountsFile)) {
        setErrorResponse(res, 500, "Failed to persist transfer balances.");
        return;
    }

    if (note[0] == '\0') {
        snprintf(note, sizeof(note), "Fund transfer to %s", receiver->name);
    }

    recordTransaction(bank, sender->accountNumber, receiver->accountNumber, "TRANSFER", amount, sender->balance, note);

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"message\":\"Transfer completed successfully.\",\"sender\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, sender);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",\"receiver\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, receiver);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 7. Display All Accounts */
void displayAccounts(const BankSystem *bank, const char *searchQuery, const char *typeFilter, BankingResponse *res) {
    size_t off = 0;
    size_t i;
    int first = 1;
    size_t matched = 0;

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "{\"success\":true,\"accounts\":[");

    for (i = 0; i < bank->accounts.count; i++) {
        const Account *a = &bank->accounts.items[i];
        char accNoStr[32];

        if (typeFilter && *typeFilter != '\0' && strcmp(typeFilter, "All") != 0) {
            if (strcmp(a->accountType, typeFilter) != 0) {
                continue;
            }
        }

        if (searchQuery && *searchQuery != '\0') {
            snprintf(accNoStr, sizeof(accNoStr), "%lld", a->accountNumber);
            if (!strContainsCaseInsensitive(a->name, searchQuery) &&
                !strContainsCaseInsensitive(accNoStr, searchQuery) &&
                !strContainsCaseInsensitive(a->phone, searchQuery)) {
                continue;
            }
        }

        if (!first) {
            appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",");
        }
        appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, a);
        first = 0;
        matched++;
    }

    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "],\"count\":%zu}", matched);
}

/* 8. Update Account */
void updateAccount(BankSystem *bank, long long accountNumber, const char *requestBody, BankingResponse *res) {
    Account *acc = findAccountByNumber(&bank->accounts, accountNumber);
    char newName[MAX_NAME_LEN];
    int newAge = 0;
    char newPhone[MAX_PHONE_LEN];
    char newAddress[MAX_ADDRESS_LEN];
    char newType[MAX_TYPE_LEN];
    char errorMsg[256];
    size_t off = 0;

    if (!acc) {
        setErrorResponse(res, 404, "Account not found. Cannot update non-existent account.");
        return;
    }

    snprintf(newName, sizeof(newName), "%s", acc->name);
    newAge = acc->age;
    snprintf(newPhone, sizeof(newPhone), "%s", acc->phone);
    snprintf(newAddress, sizeof(newAddress), "%s", acc->address);
    snprintf(newType, sizeof(newType), "%s", acc->accountType);

    jsonGetString(requestBody, "name", newName, sizeof(newName));
    jsonGetInt(requestBody, "age", &newAge);
    jsonGetString(requestBody, "phone", newPhone, sizeof(newPhone));
    jsonGetString(requestBody, "address", newAddress, sizeof(newAddress));
    jsonGetString(requestBody, "accountType", newType, sizeof(newType));

    if (!validateCustomerInput(newName, newAge, newPhone, newAddress, newType, errorMsg, sizeof(errorMsg))) {
        setErrorResponse(res, 400, errorMsg);
        return;
    }

    snprintf(acc->name, sizeof(acc->name), "%s", newName);
    acc->age = newAge;
    snprintf(acc->phone, sizeof(acc->phone), "%s", newPhone);
    snprintf(acc->address, sizeof(acc->address), "%s", newAddress);
    snprintf(acc->accountType, sizeof(acc->accountType), "%s", newType);

    if (!saveAccountsToFile(&bank->accounts, bank->accountsFile)) {
        setErrorResponse(res, 500, "Failed to persist account update.");
        return;
    }

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"message\":\"Account information updated successfully.\",\"account\":");
    appendAccountJson(res->jsonBody, sizeof(res->jsonBody), &off, acc);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 9. Delete Account */
void deleteAccount(BankSystem *bank, long long accountNumber, BankingResponse *res) {
    const Account *acc = findAccountByNumberConst(&bank->accounts, accountNumber);
    char deletedName[MAX_NAME_LEN];
    size_t off = 0;

    if (!acc) {
        setErrorResponse(res, 404, "Account not found. Cannot delete non-existent account.");
        return;
    }

    snprintf(deletedName, sizeof(deletedName), "%s", acc->name);
    if (!removeAccountFromStore(&bank->accounts, accountNumber)) {
        setErrorResponse(res, 500, "Failed to remove account from memory store.");
        return;
    }

    if (!saveAccountsToFile(&bank->accounts, bank->accountsFile)) {
        setErrorResponse(res, 500, "Failed to persist account deletion.");
        return;
    }

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"message\":\"Account deleted successfully.\",\"deletedAccountNumber\":%lld,\"deletedName\":",
              accountNumber);
    appendJsonEscaped(res->jsonBody, sizeof(res->jsonBody), &off, deletedName);
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "}");
}

/* 10. Transaction History */
void transactionHistory(const BankSystem *bank, long long filterAccountNumber, const char *typeFilter, BankingResponse *res) {
    size_t off = 0;
    size_t i;
    int first = 1;
    size_t count = 0;

    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "{\"success\":true,\"transactions\":[");

    /* Return newest transactions first */
    for (i = bank->transactions.count; i > 0; i--) {
        const Transaction *t = &bank->transactions.items[i - 1];

        if (filterAccountNumber > 0) {
            if (t->accountNumber != filterAccountNumber && t->targetAccountNumber != filterAccountNumber) {
                continue;
            }
        }

        if (typeFilter && *typeFilter != '\0' && strcmp(typeFilter, "ALL") != 0) {
            if (strcmp(t->type, typeFilter) != 0) {
                continue;
            }
        }

        if (!first) {
            appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, ",");
        }
        appendTransactionJson(res->jsonBody, sizeof(res->jsonBody), &off, t);
        first = 0;
        count++;
    }

    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off, "],\"count\":%zu}", count);
}

/* Dashboard Summary Statistics */
void getDashboardStats(const BankSystem *bank, BankingResponse *res) {
    size_t i;
    double totalBalance = 0.0;
    size_t savingsCount = 0;
    size_t currentCount = 0;
    double totalDeposits = 0.0;
    double totalWithdrawals = 0.0;
    double totalTransfers = 0.0;
    size_t off = 0;

    for (i = 0; i < bank->accounts.count; i++) {
        const Account *a = &bank->accounts.items[i];
        totalBalance += a->balance;
        if (strcmp(a->accountType, "Savings") == 0) {
            savingsCount++;
        } else if (strcmp(a->accountType, "Current") == 0) {
            currentCount++;
        }
    }

    for (i = 0; i < bank->transactions.count; i++) {
        const Transaction *t = &bank->transactions.items[i];
        if (strcmp(t->type, "DEPOSIT") == 0) {
            totalDeposits += t->amount;
        } else if (strcmp(t->type, "WITHDRAW") == 0) {
            totalWithdrawals += t->amount;
        } else if (strcmp(t->type, "TRANSFER") == 0) {
            totalTransfers += t->amount;
        }
    }

    res->statusCode = 200;
    res->success = 1;
    appendFmt(
        res->jsonBody,
        sizeof(res->jsonBody),
        &off,
        "{\"success\":true,\"totalAccounts\":%zu,\"totalBalance\":%.2f,\"savingsCount\":%zu,"
        "\"currentCount\":%zu,\"totalTransactions\":%zu,\"totalDeposits\":%.2f,"
        "\"totalWithdrawals\":%.2f,\"totalTransfers\":%.2f}",
        bank->accounts.count,
        totalBalance,
        savingsCount,
        currentCount,
        bank->transactions.count,
        totalDeposits,
        totalWithdrawals,
        totalTransfers
    );
}

void getNextAccountNumber(const BankSystem *bank, BankingResponse *res) {
    long long nextNo = generateUniqueAccountNumber(&bank->accounts);
    size_t off = 0;
    res->statusCode = 200;
    res->success = 1;
    appendFmt(res->jsonBody, sizeof(res->jsonBody), &off,
              "{\"success\":true,\"accountNumber\":%lld}", nextNo);
}
