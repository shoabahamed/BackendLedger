export function getUser(req) {
    if (!req.user)
        throw new Error("req.user missing: route needs authMiddleware");
    return req.user;
}
//# sourceMappingURL=getUser.js.map