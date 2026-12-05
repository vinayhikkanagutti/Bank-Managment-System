#include "banking.h"

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _WIN32
  #define WIN32_LEAN_AND_MEAN
  #include <winsock2.h>
  #include <ws2tcpip.h>
  typedef SOCKET SocketHandle;
  #define INVALID_SOCK INVALID_SOCKET
  #define closeSocket(s) closesocket(s)
#else
  #include <arpa/inet.h>
  #include <netinet/in.h>
  #include <sys/socket.h>
  #include <unistd.h>
  typedef int SocketHandle;
  #define INVALID_SOCK -1
  #define closeSocket(s) close(s)
#endif

typedef enum {
    ROUTE_UNKNOWN = 0,
    ROUTE_OPTIONS,
    ROUTE_HEALTH,
    ROUTE_STATS,
    ROUTE_NEXT_ACC_NO,
    ROUTE_ACCOUNTS_LIST,
    ROUTE_ACCOUNT_CREATE,
    ROUTE_ACCOUNT_DETAIL,
    ROUTE_ACCOUNT_BALANCE,
    ROUTE_ACCOUNT_UPDATE,
    ROUTE_ACCOUNT_DELETE,
    ROUTE_DEPOSIT,
    ROUTE_WITHDRAW,
    ROUTE_TRANSFER,
    ROUTE_TRANSACTIONS,
    ROUTE_STATIC_INDEX,
    ROUTE_STATIC_CSS,
    ROUTE_STATIC_JS
} HttpRoute;

static int fileExists(const char *path) {
    FILE *fp = fopen(path, "r");
    if (fp) {
        fclose(fp);
        return 1;
    }
    return 0;
}

static void urlDecode(const char *src, char *dest, size_t maxLen) {
    size_t i = 0;
    while (*src && i + 1 < maxLen) {
        if (*src == '%' && isxdigit((unsigned char)src[1]) && isxdigit((unsigned char)src[2])) {
            char hex[3] = { src[1], src[2], '\0' };
            dest[i++] = (char)strtol(hex, NULL, 16);
            src += 3;
        } else if (*src == '+') {
            dest[i++] = ' ';
            src++;
        } else {
            dest[i++] = *src++;
        }
    }
    dest[i] = '\0';
}

static void getQueryParam(const char *query, const char *key, char *out, size_t maxLen) {
    size_t keyLen = strlen(key);
    const char *p = query;
    out[0] = '\0';

    while (p && *p) {
        const char *amp = strchr(p, '&');
        size_t partLen = amp ? (size_t)(amp - p) : strlen(p);

        if (partLen > keyLen && strncmp(p, key, keyLen) == 0 && p[keyLen] == '=') {
            char raw[256];
            size_t valLen = partLen - keyLen - 1;
            if (valLen >= sizeof(raw)) {
                valLen = sizeof(raw) - 1;
            }
            memcpy(raw, p + keyLen + 1, valLen);
            raw[valLen] = '\0';
            urlDecode(raw, out, maxLen);
            return;
        }
        p = amp ? (amp + 1) : NULL;
    }
}

static const char *getStatusText(int code) {
    switch (code) {
        case 200: return "OK";
        case 201: return "Created";
        case 204: return "No Content";
        case 400: return "Bad Request";
        case 404: return "Not Found";
        case 409: return "Conflict";
        default: return "Internal Server Error";
    }
}

static void sendHttpResponse(SocketHandle clientSock, int statusCode, const char *contentType, const char *body, size_t bodyLen) {
    char header[1024];
    int headerLen = snprintf(
        header,
        sizeof(header),
        "HTTP/1.1 %d %s\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %zu\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type, Authorization\r\n"
        "Connection: close\r\n\r\n",
        statusCode,
        getStatusText(statusCode),
        contentType,
        bodyLen
    );

    send(clientSock, header, (int)headerLen, 0);
    if (body && bodyLen > 0) {
        size_t sent = 0;
        while (sent < bodyLen) {
            int n = send(clientSock, body + sent, (int)(bodyLen - sent), 0);
            if (n <= 0) {
                break;
            }
            sent += (size_t)n;
        }
    }
}

static void serveStaticFile(SocketHandle clientSock, const char *filepath, const char *contentType) {
    FILE *fp = fopen(filepath, "rb");
    char *buf;
    long size;

    if (!fp) {
        const char *notFound = "{\"success\":false,\"error\":\"File not found.\"}";
        sendHttpResponse(clientSock, 404, "application/json", notFound, strlen(notFound));
        return;
    }

    fseek(fp, 0, SEEK_END);
    size = ftell(fp);
    fseek(fp, 0, SEEK_SET);
    if (size < 0) {
        fclose(fp);
        return;
    }

    buf = (char *)malloc((size_t)size + 1);
    if (!buf) {
        fclose(fp);
        return;
    }

    if (size > 0) {
        size_t n = fread(buf, 1, (size_t)size, fp);
        buf[n] = '\0';
        sendHttpResponse(clientSock, 200, contentType, buf, n);
    } else {
        sendHttpResponse(clientSock, 200, contentType, "", 0);
    }

    free(buf);
    fclose(fp);
}

static HttpRoute resolveRoute(const char *method, const char *path, long long *outAccNo) {
    *outAccNo = 0;

    if (strcmp(method, "OPTIONS") == 0) {
        return ROUTE_OPTIONS;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/api/health") == 0) {
        return ROUTE_HEALTH;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/api/stats") == 0) {
        return ROUTE_STATS;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/api/accounts/next-number") == 0) {
        return ROUTE_NEXT_ACC_NO;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/api/accounts") == 0) {
        return ROUTE_ACCOUNTS_LIST;
    }
    if (strcmp(method, "POST") == 0 && strcmp(path, "/api/accounts") == 0) {
        return ROUTE_ACCOUNT_CREATE;
    }
    if (strncmp(path, "/api/accounts/", 14) == 0) {
        const char *rest = path + 14;
        char *endPtr = NULL;
        long long accNo = strtoll(rest, &endPtr, 10);
        if (accNo > 0) {
            *outAccNo = accNo;
            if (strcmp(method, "GET") == 0 && *endPtr == '\0') {
                return ROUTE_ACCOUNT_DETAIL;
            }
            if (strcmp(method, "GET") == 0 && strcmp(endPtr, "/balance") == 0) {
                return ROUTE_ACCOUNT_BALANCE;
            }
            if (strcmp(method, "PUT") == 0 && *endPtr == '\0') {
                return ROUTE_ACCOUNT_UPDATE;
            }
            if (strcmp(method, "DELETE") == 0 && *endPtr == '\0') {
                return ROUTE_ACCOUNT_DELETE;
            }
        }
    }
    if (strcmp(method, "POST") == 0 && strcmp(path, "/api/deposit") == 0) {
        return ROUTE_DEPOSIT;
    }
    if (strcmp(method, "POST") == 0 && strcmp(path, "/api/withdraw") == 0) {
        return ROUTE_WITHDRAW;
    }
    if (strcmp(method, "POST") == 0 && strcmp(path, "/api/transfer") == 0) {
        return ROUTE_TRANSFER;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/api/transactions") == 0) {
        return ROUTE_TRANSACTIONS;
    }
    if (strcmp(method, "GET") == 0 && (strcmp(path, "/") == 0 || strcmp(path, "/index.html") == 0)) {
        return ROUTE_STATIC_INDEX;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/style.css") == 0) {
        return ROUTE_STATIC_CSS;
    }
    if (strcmp(method, "GET") == 0 && strcmp(path, "/script.js") == 0) {
        return ROUTE_STATIC_JS;
    }

    return ROUTE_UNKNOWN;
}

static int findHeaderContentLength(const char *headers) {
    const char *p = headers;
    while (*p) {
        if (tolower((unsigned char)p[0]) == 'c' &&
            tolower((unsigned char)p[1]) == 'o' &&
            tolower((unsigned char)p[2]) == 'n' &&
            tolower((unsigned char)p[3]) == 't' &&
            tolower((unsigned char)p[4]) == 'e' &&
            tolower((unsigned char)p[5]) == 'n' &&
            tolower((unsigned char)p[6]) == 't' &&
            p[7] == '-' &&
            tolower((unsigned char)p[8]) == 'l') {
            const char *colon = strchr(p, ':');
            if (colon) {
                return atoi(colon + 1);
            }
        }
        p = strchr(p, '\n');
        if (!p) {
            break;
        }
        p++;
    }
    return 0;
}

static void handleClient(SocketHandle clientSock, BankSystem *bank, const char *frontendDir) {
    char buffer[65536];
    int totalRead = 0;
    char *headerEnd = NULL;
    int contentLength = 0;
    char method[16] = {0};
    char fullUrl[512] = {0};
    char path[512] = {0};
    char query[512] = {0};
    char *qMark;
    char *body = "";
    long long accNo = 0;
    HttpRoute route;
    BankingResponse res;
    char staticPath[512];

    while (totalRead < (int)sizeof(buffer) - 1) {
        int n = recv(clientSock, buffer + totalRead, (int)sizeof(buffer) - 1 - totalRead, 0);
        if (n <= 0) {
            break;
        }
        totalRead += n;
        buffer[totalRead] = '\0';

        if (!headerEnd) {
            headerEnd = strstr(buffer, "\r\n\r\n");
            if (headerEnd) {
                contentLength = findHeaderContentLength(buffer);
            }
        }
        if (headerEnd) {
            size_t headerSize = (size_t)(headerEnd - buffer) + 4;
            if (totalRead >= (int)(headerSize + (size_t)contentLength)) {
                break;
            }
        }
    }

    if (totalRead <= 0) {
        closeSocket(clientSock);
        return;
    }

    if (sscanf(buffer, "%15s %511s", method, fullUrl) != 2) {
        closeSocket(clientSock);
        return;
    }

    qMark = strchr(fullUrl, '?');
    if (qMark) {
        size_t pLen = (size_t)(qMark - fullUrl);
        if (pLen >= sizeof(path)) {
            pLen = sizeof(path) - 1;
        }
        memcpy(path, fullUrl, pLen);
        path[pLen] = '\0';
        snprintf(query, sizeof(query), "%s", qMark + 1);
    } else {
        snprintf(path, sizeof(path), "%s", fullUrl);
    }

    if (headerEnd) {
        body = headerEnd + 4;
    }

    memset(&res, 0, sizeof(BankingResponse));
    route = resolveRoute(method, path, &accNo);

    switch (route) {
        case ROUTE_OPTIONS:
            sendHttpResponse(clientSock, 204, "text/plain", "", 0);
            closeSocket(clientSock);
            return;

        case ROUTE_HEALTH: {
            const char *health = "{\"success\":true,\"status\":\"ok\",\"backend\":\"C HTTP Server\"}";
            sendHttpResponse(clientSock, 200, "application/json", health, strlen(health));
            closeSocket(clientSock);
            return;
        }

        case ROUTE_STATS:
            getDashboardStats(bank, &res);
            break;

        case ROUTE_NEXT_ACC_NO:
            getNextAccountNumber(bank, &res);
            break;

        case ROUTE_ACCOUNTS_LIST: {
            char searchQ[128];
            char typeF[32];
            getQueryParam(query, "search", searchQ, sizeof(searchQ));
            getQueryParam(query, "type", typeF, sizeof(typeF));
            displayAccounts(bank, searchQ, typeF, &res);
            break;
        }

        case ROUTE_ACCOUNT_CREATE:
            createAccount(bank, body, &res);
            break;

        case ROUTE_ACCOUNT_DETAIL:
            searchAccount(bank, accNo, &res);
            break;

        case ROUTE_ACCOUNT_BALANCE:
            checkBalance(bank, accNo, &res);
            break;

        case ROUTE_ACCOUNT_UPDATE:
            updateAccount(bank, accNo, body, &res);
            break;

        case ROUTE_ACCOUNT_DELETE:
            deleteAccount(bank, accNo, &res);
            break;

        case ROUTE_DEPOSIT:
            depositMoney(bank, body, &res);
            break;

        case ROUTE_WITHDRAW:
            withdrawMoney(bank, body, &res);
            break;

        case ROUTE_TRANSFER:
            transferMoney(bank, body, &res);
            break;

        case ROUTE_TRANSACTIONS: {
            char accParam[32];
            char typeF[32];
            long long filterAcc = 0;
            getQueryParam(query, "accountNumber", accParam, sizeof(accParam));
            getQueryParam(query, "type", typeF, sizeof(typeF));
            if (accParam[0] != '\0') {
                filterAcc = strtoll(accParam, NULL, 10);
            }
            transactionHistory(bank, filterAcc, typeF, &res);
            break;
        }

        case ROUTE_STATIC_INDEX:
            snprintf(staticPath, sizeof(staticPath), "%s/index.html", frontendDir);
            serveStaticFile(clientSock, staticPath, "text/html; charset=utf-8");
            closeSocket(clientSock);
            return;

        case ROUTE_STATIC_CSS:
            snprintf(staticPath, sizeof(staticPath), "%s/style.css", frontendDir);
            serveStaticFile(clientSock, staticPath, "text/css; charset=utf-8");
            closeSocket(clientSock);
            return;

        case ROUTE_STATIC_JS:
            snprintf(staticPath, sizeof(staticPath), "%s/script.js", frontendDir);
            serveStaticFile(clientSock, staticPath, "application/javascript; charset=utf-8");
            closeSocket(clientSock);
            return;

        case ROUTE_UNKNOWN:
        default:
            res.statusCode = 404;
            snprintf(res.jsonBody, sizeof(res.jsonBody), "{\"success\":false,\"error\":\"Endpoint not found.\"}");
            break;
    }

    sendHttpResponse(clientSock, res.statusCode, "application/json", res.jsonBody, strlen(res.jsonBody));
    closeSocket(clientSock);
}

int main(int argc, char *argv[]) {
    int port = 8080;
    const char *dataDir = NULL;
    const char *frontendDir = NULL;
    int i;
    BankSystem bank;
    SocketHandle serverSock;
    struct sockaddr_in serverAddr;
    int opt = 1;

    for (i = 1; i < argc; i++) {
        if (strcmp(argv[i], "--port") == 0 && i + 1 < argc) {
            port = atoi(argv[++i]);
        } else if (strcmp(argv[i], "--data-dir") == 0 && i + 1 < argc) {
            dataDir = argv[++i];
        } else if (strcmp(argv[i], "--frontend-dir") == 0 && i + 1 < argc) {
            frontendDir = argv[++i];
        }
    }

    if (!dataDir) {
        if (fileExists("data/accounts.csv")) {
            dataDir = "data";
        } else if (fileExists("../data/accounts.csv")) {
            dataDir = "../data";
        } else {
            dataDir = "Bank_Management_System/data";
        }
    }

    if (!frontendDir) {
        if (fileExists("frontend/index.html")) {
            frontendDir = "frontend";
        } else if (fileExists("../frontend/index.html")) {
            frontendDir = "../frontend";
        } else {
            frontendDir = "Bank_Management_System/frontend";
        }
    }

    if (!initBankSystem(&bank, dataDir)) {
        fprintf(stderr, "Error: Failed to initialize Bank Management System with data dir: %s\n", dataDir);
        return 1;
    }

#ifdef _WIN32
    WSADATA wsaData;
    if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0) {
        fprintf(stderr, "Error: WSAStartup failed.\n");
        shutdownBankSystem(&bank);
        return 1;
    }
#endif

    serverSock = socket(AF_INET, SOCK_STREAM, 0);
    if (serverSock == INVALID_SOCK) {
        fprintf(stderr, "Error: Failed to create socket.\n");
        shutdownBankSystem(&bank);
        return 1;
    }

    setsockopt(serverSock, SOL_SOCKET, SO_REUSEADDR, (const char *)&opt, sizeof(opt));

    memset(&serverAddr, 0, sizeof(serverAddr));
    serverAddr.sin_family = AF_INET;
    serverAddr.sin_addr.s_addr = INADDR_ANY;
    serverAddr.sin_port = htons((unsigned short)port);

    if (bind(serverSock, (struct sockaddr *)&serverAddr, sizeof(serverAddr)) < 0) {
        fprintf(stderr, "Error: Failed to bind port %d.\n", port);
        closeSocket(serverSock);
        shutdownBankSystem(&bank);
        return 1;
    }

    if (listen(serverSock, 32) < 0) {
        fprintf(stderr, "Error: Failed to listen on port %d.\n", port);
        closeSocket(serverSock);
        shutdownBankSystem(&bank);
        return 1;
    }

    printf("Bank Management System C HTTP Server running on http://localhost:%d\n", port);
    printf("Loaded %zu accounts and %zu transactions from %s\n",
           bank.accounts.count, bank.transactions.count, dataDir);
    fflush(stdout);

    while (1) {
        struct sockaddr_in clientAddr;
        socklen_t clientLen = sizeof(clientAddr);
        SocketHandle clientSock = accept(serverSock, (struct sockaddr *)&clientAddr, &clientLen);
        if (clientSock == INVALID_SOCK) {
            continue;
        }
        handleClient(clientSock, &bank, frontendDir);
    }

    closeSocket(serverSock);
    shutdownBankSystem(&bank);
#ifdef _WIN32
    WSACleanup();
#endif
    return 0;
}
