#include "account.h"

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static void safeCopy(char *dest, size_t destSize, const char *src) {
    if (destSize == 0) {
        return;
    }
    if (!src) {
        dest[0] = '\0';
        return;
    }
    snprintf(dest, destSize, "%s", src);
}

static void trimWhitespace(char *str) {
    char *start = str;
    char *end;
    size_t len;

    if (!str || *str == '\0') {
        return;
    }

    while (*start && isspace((unsigned char)*start)) {
        start++;
    }
    if (start != str) {
        memmove(str, start, strlen(start) + 1);
    }

    len = strlen(str);
    if (len == 0) {
        return;
    }
    end = str + len - 1;
    while (end >= str && isspace((unsigned char)*end)) {
        *end = '\0';
        end--;
    }
}

void initAccountStore(AccountStore *store) {
    store->items = NULL;
    store->count = 0;
    store->capacity = 0;
}

void freeAccountStore(AccountStore *store) {
    free(store->items);
    store->items = NULL;
    store->count = 0;
    store->capacity = 0;
}

int addAccountToStore(AccountStore *store, const Account *acc) {
    if (store->count >= store->capacity) {
        size_t newCap = (store->capacity == 0) ? 16 : store->capacity * 2;
        Account *resized = (Account *)realloc(store->items, newCap * sizeof(Account));
        if (!resized) {
            return 0;
        }
        store->items = resized;
        store->capacity = newCap;
    }
    store->items[store->count] = *acc;
    store->count++;
    return 1;
}

int removeAccountFromStore(AccountStore *store, long long accountNumber) {
    size_t i;
    for (i = 0; i < store->count; i++) {
        if (store->items[i].accountNumber == accountNumber) {
            size_t j;
            for (j = i; j + 1 < store->count; j++) {
                store->items[j] = store->items[j + 1];
            }
            store->count--;
            return 1;
        }
    }
    return 0;
}

void initTransactionStore(TransactionStore *store) {
    store->items = NULL;
    store->count = 0;
    store->capacity = 0;
}

void freeTransactionStore(TransactionStore *store) {
    free(store->items);
    store->items = NULL;
    store->count = 0;
    store->capacity = 0;
}

int addTransactionToStore(TransactionStore *store, const Transaction *txn) {
    if (store->count >= store->capacity) {
        size_t newCap = (store->capacity == 0) ? 32 : store->capacity * 2;
        Transaction *resized = (Transaction *)realloc(store->items, newCap * sizeof(Transaction));
        if (!resized) {
            return 0;
        }
        store->items = resized;
        store->capacity = newCap;
    }
    store->items[store->count] = *txn;
    store->count++;
    return 1;
}

/* Parse a single CSV line supporting double-quoted fields */
static int parseCsvLine(const char *line, char fields[][256], int maxFields) {
    int fieldIdx = 0;
    int charIdx = 0;
    int inQuotes = 0;
    const char *p = line;

    while (*p && (*p == '\r' || *p == '\n')) {
        p++;
    }
    if (*p == '\0') {
        return 0;
    }

    fields[0][0] = '\0';

    while (*p != '\0') {
        char c = *p;
        if (c == '\r' || c == '\n') {
            break;
        }
        if (c == '"') {
            if (inQuotes && *(p + 1) == '"') {
                if (charIdx < 255) {
                    fields[fieldIdx][charIdx++] = '"';
                }
                p += 2;
                continue;
            }
            inQuotes = !inQuotes;
            p++;
            continue;
        }
        if (c == ',' && !inQuotes) {
            fields[fieldIdx][charIdx] = '\0';
            fieldIdx++;
            if (fieldIdx >= maxFields) {
                break;
            }
            charIdx = 0;
            fields[fieldIdx][0] = '\0';
            p++;
            continue;
        }
        if (charIdx < 255) {
            fields[fieldIdx][charIdx++] = c;
        }
        p++;
    }

    if (fieldIdx < maxFields) {
        fields[fieldIdx][charIdx] = '\0';
        fieldIdx++;
    }
    return fieldIdx;
}

static void writeCsvField(FILE *fp, const char *value) {
    int needsQuotes = 0;
    const char *p;
    for (p = value; *p != '\0'; p++) {
        if (*p == ',' || *p == '"' || *p == '\n' || *p == '\r') {
            needsQuotes = 1;
            break;
        }
    }
    if (!needsQuotes) {
        fputs(value, fp);
        return;
    }
    fputc('"', fp);
    for (p = value; *p != '\0'; p++) {
        if (*p == '"') {
            fputs("\"\"", fp);
        } else if (*p == '\r' || *p == '\n') {
            fputc(' ', fp);
        } else {
            fputc(*p, fp);
        }
    }
    fputc('"', fp);
}

int loadAccountsFromFile(AccountStore *store, const char *filepath) {
    FILE *fp = fopen(filepath, "r");
    char line[1024];
    int lineNum = 0;

    if (!fp) {
        /* Create file with header if it does not exist */
        return saveAccountsToFile(store, filepath);
    }

    while (fgets(line, sizeof(line), fp) != NULL) {
        char fields[8][256];
        int count;
        Account acc;

        lineNum++;
        if (lineNum == 1 && strncmp(line, "accountNumber,", 14) == 0) {
            continue;
        }
        count = parseCsvLine(line, fields, 8);
        if (count < 7) {
            continue;
        }

        memset(&acc, 0, sizeof(Account));
        acc.accountNumber = strtoll(fields[0], NULL, 10);
        if (acc.accountNumber <= 0) {
            continue;
        }
        safeCopy(acc.name, sizeof(acc.name), fields[1]);
        acc.age = atoi(fields[2]);
        safeCopy(acc.phone, sizeof(acc.phone), fields[3]);
        safeCopy(acc.address, sizeof(acc.address), fields[4]);
        safeCopy(acc.accountType, sizeof(acc.accountType), fields[5]);
        acc.balance = strtod(fields[6], NULL);
        if (count >= 8) {
            safeCopy(acc.createdAt, sizeof(acc.createdAt), fields[7]);
        } else {
            getCurrentTimestamp(acc.createdAt, sizeof(acc.createdAt));
        }

        addAccountToStore(store, &acc);
    }

    fclose(fp);
    return 1;
}

int saveAccountsToFile(const AccountStore *store, const char *filepath) {
    FILE *fp = fopen(filepath, "w");
    size_t i;

    if (!fp) {
        return 0;
    }

    fprintf(fp, "accountNumber,name,age,phone,address,accountType,balance,createdAt\n");
    for (i = 0; i < store->count; i++) {
        const Account *a = &store->items[i];
        fprintf(fp, "%lld,", a->accountNumber);
        writeCsvField(fp, a->name);
        fprintf(fp, ",%d,", a->age);
        writeCsvField(fp, a->phone);
        fputc(',', fp);
        writeCsvField(fp, a->address);
        fputc(',', fp);
        writeCsvField(fp, a->accountType);
        fprintf(fp, ",%.2f,", a->balance);
        writeCsvField(fp, a->createdAt);
        fputc('\n', fp);
    }

    fclose(fp);
    return 1;
}

int loadTransactionsFromFile(TransactionStore *store, const char *filepath) {
    FILE *fp = fopen(filepath, "r");
    char line[1024];
    int lineNum = 0;

    if (!fp) {
        return saveTransactionsToFile(store, filepath);
    }

    while (fgets(line, sizeof(line), fp) != NULL) {
        char fields[8][256];
        int count;
        Transaction txn;

        lineNum++;
        if (lineNum == 1 && strncmp(line, "transactionId,", 14) == 0) {
            continue;
        }
        count = parseCsvLine(line, fields, 8);
        if (count < 7) {
            continue;
        }

        memset(&txn, 0, sizeof(Transaction));
        safeCopy(txn.transactionId, sizeof(txn.transactionId), fields[0]);
        txn.accountNumber = strtoll(fields[1], NULL, 10);
        txn.targetAccountNumber = strtoll(fields[2], NULL, 10);
        safeCopy(txn.type, sizeof(txn.type), fields[3]);
        txn.amount = strtod(fields[4], NULL);
        txn.balanceAfter = strtod(fields[5], NULL);
        safeCopy(txn.timestamp, sizeof(txn.timestamp), fields[6]);
        if (count >= 8) {
            safeCopy(txn.note, sizeof(txn.note), fields[7]);
        }

        addTransactionToStore(store, &txn);
    }

    fclose(fp);
    return 1;
}

int saveTransactionsToFile(const TransactionStore *store, const char *filepath) {
    FILE *fp = fopen(filepath, "w");
    size_t i;

    if (!fp) {
        return 0;
    }

    fprintf(fp, "transactionId,accountNumber,targetAccountNumber,type,amount,balanceAfter,timestamp,note\n");
    for (i = 0; i < store->count; i++) {
        const Transaction *t = &store->items[i];
        writeCsvField(fp, t->transactionId);
        fprintf(fp, ",%lld,%lld,", t->accountNumber, t->targetAccountNumber);
        writeCsvField(fp, t->type);
        fprintf(fp, ",%.2f,%.2f,", t->amount, t->balanceAfter);
        writeCsvField(fp, t->timestamp);
        fputc(',', fp);
        writeCsvField(fp, t->note);
        fputc('\n', fp);
    }

    fclose(fp);
    return 1;
}

Account *findAccountByNumber(AccountStore *store, long long accountNumber) {
    size_t i;
    for (i = 0; i < store->count; i++) {
        if (store->items[i].accountNumber == accountNumber) {
            return &store->items[i];
        }
    }
    return NULL;
}

const Account *findAccountByNumberConst(const AccountStore *store, long long accountNumber) {
    size_t i;
    for (i = 0; i < store->count; i++) {
        if (store->items[i].accountNumber == accountNumber) {
            return &store->items[i];
        }
    }
    return NULL;
}

long long generateUniqueAccountNumber(const AccountStore *store) {
    long long maxAcc = 1001001000LL;
    size_t i;
    for (i = 0; i < store->count; i++) {
        if (store->items[i].accountNumber > maxAcc) {
            maxAcc = store->items[i].accountNumber;
        }
    }
    long long candidate = maxAcc + 1;
    while (findAccountByNumberConst(store, candidate) != NULL) {
        candidate++;
    }
    return candidate;
}

void generateTransactionId(const TransactionStore *store, char *outId, size_t maxLen) {
    long long maxNum = 100000LL;
    size_t i;
    for (i = 0; i < store->count; i++) {
        if (strncmp(store->items[i].transactionId, "TXN", 3) == 0) {
            long long num = strtoll(store->items[i].transactionId + 3, NULL, 10);
            if (num > maxNum) {
                maxNum = num;
            }
        }
    }
    snprintf(outId, maxLen, "TXN%lld", maxNum + 1);
}

void getCurrentTimestamp(char *buffer, size_t maxLen) {
    time_t now = time(NULL);
    struct tm *tmInfo = localtime(&now);
    if (tmInfo) {
        strftime(buffer, maxLen, "%Y-%m-%d %H:%M:%S", tmInfo);
    } else {
        snprintf(buffer, maxLen, "2026-01-01 00:00:00");
    }
}

int validateCustomerInput(
    const char *name,
    int age,
    const char *phone,
    const char *address,
    const char *accountType,
    char *errorMsg,
    size_t errorMsgLen
) {
    char cleanName[MAX_NAME_LEN];
    char cleanPhone[MAX_PHONE_LEN];
    char cleanAddr[MAX_ADDRESS_LEN];
    size_t i;
    int digitCount = 0;

    safeCopy(cleanName, sizeof(cleanName), name);
    safeCopy(cleanPhone, sizeof(cleanPhone), phone);
    safeCopy(cleanAddr, sizeof(cleanAddr), address);
    trimWhitespace(cleanName);
    trimWhitespace(cleanPhone);
    trimWhitespace(cleanAddr);

    if (strlen(cleanName) < 2) {
        snprintf(errorMsg, errorMsgLen, "Customer name must be at least 2 characters long.");
        return 0;
    }

    if (age < 18 || age > 120) {
        snprintf(errorMsg, errorMsgLen, "Customer age must be between 18 and 120.");
        return 0;
    }

    for (i = 0; cleanPhone[i] != '\0'; i++) {
        if (isdigit((unsigned char)cleanPhone[i])) {
            digitCount++;
        } else if (cleanPhone[i] != '+' && cleanPhone[i] != '-' && cleanPhone[i] != ' ') {
            snprintf(errorMsg, errorMsgLen, "Phone number contains invalid characters.");
            return 0;
        }
    }
    if (digitCount < 10 || digitCount > 15) {
        snprintf(errorMsg, errorMsgLen, "Phone number must contain 10 to 15 digits.");
        return 0;
    }

    if (strlen(cleanAddr) < 5) {
        snprintf(errorMsg, errorMsgLen, "Address must be at least 5 characters long.");
        return 0;
    }

    if (strcmp(accountType, "Savings") != 0 && strcmp(accountType, "Current") != 0) {
        snprintf(errorMsg, errorMsgLen, "Account type must be either 'Savings' or 'Current'.");
        return 0;
    }

    return 1;
}
