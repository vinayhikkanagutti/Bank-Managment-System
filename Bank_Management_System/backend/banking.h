#ifndef BANKING_H
#define BANKING_H

#include "account.h"

typedef struct {
    int statusCode;
    int success;
    char jsonBody[65536];
} BankingResponse;

typedef struct {
    AccountStore accounts;
    TransactionStore transactions;
    char accountsFile[512];
    char transactionsFile[512];
} BankSystem;

/* Initialize and shutdown bank system */
int initBankSystem(BankSystem *bank, const char *dataDir);
void shutdownBankSystem(BankSystem *bank);

/* Core 10 modular banking operations */
void createAccount(BankSystem *bank, const char *requestBody, BankingResponse *res);
void depositMoney(BankSystem *bank, const char *requestBody, BankingResponse *res);
void withdrawMoney(BankSystem *bank, const char *requestBody, BankingResponse *res);
void checkBalance(const BankSystem *bank, long long accountNumber, BankingResponse *res);
void searchAccount(const BankSystem *bank, long long accountNumber, BankingResponse *res);
void transferMoney(BankSystem *bank, const char *requestBody, BankingResponse *res);
void displayAccounts(const BankSystem *bank, const char *searchQuery, const char *typeFilter, BankingResponse *res);
void updateAccount(BankSystem *bank, long long accountNumber, const char *requestBody, BankingResponse *res);
void deleteAccount(BankSystem *bank, long long accountNumber, BankingResponse *res);
void transactionHistory(const BankSystem *bank, long long filterAccountNumber, const char *typeFilter, BankingResponse *res);

/* Additional dashboard summary endpoint */
void getDashboardStats(const BankSystem *bank, BankingResponse *res);
void getNextAccountNumber(const BankSystem *bank, BankingResponse *res);

#endif
