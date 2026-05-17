import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { invokeContract, nativeToScVal, Address } from "../stellar.js";

const router = Router();
const CONTRACT_ID = () => process.env.IDENTITY_CONTRACT_ID;

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

// POST /api/identity/register
router.post(
  "/register",
  [body("student").isString().notEmpty(), body("institution").isString().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "register", [
        new Address(req.body.student).toScVal(),
        nativeToScVal(req.body.institution, { type: "string" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/identity/:address/verify-enrollment
router.post(
  "/:address/verify-enrollment",
  [param("address").isString().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "verify_enrollment", [
        new Address(req.params.address).toScVal(),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/identity/:address
router.get("/:address", [param("address").isString().notEmpty()], validate, async (req, res, next) => {
  try {
    const result = await invokeContract(CONTRACT_ID(), "get_profile", [
      new Address(req.params.address).toScVal(),
    ]);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
