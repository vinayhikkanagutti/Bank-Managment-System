#ifndef ACCOUNT_H
#define ACCOUNT_H

#include <stddef.h>

#define MAX_NAME_LEN 100
#define MAX_PHONE_LEN 24
#define MAX_ADDRESS_LEN 200
#define MAX_TYPE_LEN 20
#define MAX_TIME_LEN 32
#define MAX_TXN_ID_LEN 24
#define MAX_NOTE_LEN 128

typedef struct {
    long long accountNumber;
    char name[MAX_NAME_LEN];
    int age;
    char phone[MAX_PHONE_LEN];
    char address[MAX_ADDRESS_LEN];
    char accountType[MAX_TYPE_LEN];
    double balance;
    char createdAt[MAX_TIME_LEN];
} Account;

typedef struct {
    char transactionId[MAX_TXN_ID_LEN];
    long long accountNumber;
    long long targetAccountNumber;
    char type[MAX_TYPE_LEN];
    double amount;
    double balanceAfter;
    char timestamp[MAX_TIME_LEN];
    char note[MAX_NOTE_LEN];
} Transaction;

typedef struct {
    Account *items;
    size_t count;
    size_t capacity;
} AccountStore;

typedef struct {
    Transaction *items;
    size_t count;
    size_t capacity;
} TransactionStore;

/* Dynamic memory management for stores */
void initAccountStore(AccountStore *store);
void freeAccountStore(AccountStore *store);
int addAccountToStore(AccountStore *store, const Account *acc);
int removeAccountFromStore(AccountStore *store, long long accountNumber);

void initTransactionStore(TransactionStore *store);
void freeTransactionStore(TransactionStore *store);
int addTransactionToStore(TransactionStore *store, const Transaction *txn);

/* File handling (CSV persistence) */
int loadAccountsFromFile(AccountStore *store, const char *filepath);
int saveAccountsToFile(const AccountStore *store, const char *filepath);
int loadTransactionsFromFile(TransactionStore *store, const char *filepath);
int saveTransactionsToFile(const TransactionStore *store, const char *filepath);

/* Account lookup & validation utilities */
Account *findAccountByNumber(AccountStore *store, long long accountNumber);
const Account *findAccountByNumberConst(const AccountStore *store, long long accountNumber);
long long generateUniqueAccountNumber(const AccountStore *store);
void generateTransactionId(const TransactionStore *store, char *outId, size_t maxLen);
void getCurrentTimestamp(char *buffer, size_t maxLen);

int validateCustomerInput(
    const char *name,
    int age,
    const char *phone,
    const char *address,
    const char *accountType,
    char *errorMsg,
    size_t errorMsgLen
);

#endif
