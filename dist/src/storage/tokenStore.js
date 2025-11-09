"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tokenStore = exports.TokenStore = void 0;
class TokenStore {
    constructor() {
        this.storage = new Map();
    }
    set(token, record) {
        this.storage.set(token, record);
    }
    get(token) {
        return this.storage.get(token);
    }
}
exports.TokenStore = TokenStore;
exports.tokenStore = new TokenStore();
