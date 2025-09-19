// ✅ Auth middleware: check if user is logged in
export const isAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Unauthorized. Please login." });
  }
  next();
};

export const isAdmin = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Unauthorized." });
  }

  if (req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required." });
  }

  next();
};

export const isVerified = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({ error: "Unauthorized." });
  }

  if (!req.session.user.isVerified) {
    return res.status(403).json({ error: "Email verification required." });
  }

  next();
};
