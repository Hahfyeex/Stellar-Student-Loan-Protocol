import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { invokeContract, nativeToScVal, Address } from "../stellar.js";

const router = Router();
const CONTRACT_ID = () => process.env.SPONSOR_POOL_CONTRACT_ID;

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

// POST /api/sponsors/pools
router.post(
  "/pools",
  [body("sponsor").isString().notEmpty(), body("name").isString().notEmpty()],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "create_pool", [
        new Address(req.body.sponsor).toScVal(),
        nativeToScVal(req.body.name, { type: "symbol" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/sponsors/pools/:id/deposit
router.post(
  "/pools/:id/deposit",
  [param("id").isInt({ min: 1 }), body("amount").isInt({ min: 1 })],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "deposit", [
        nativeToScVal(parseInt(req.params.id), { type: "u64" }),
        nativeToScVal(req.body.amount, { type: "i128" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/sponsors/pools/:id/disburse
router.post(
  "/pools/:id/disburse",
  [
    param("id").isInt({ min: 1 }),
    body("student").isString().notEmpty(),
    body("amount").isInt({ min: 1 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "disburse_to_student", [
        nativeToScVal(parseInt(req.params.id), { type: "u64" }),
        new Address(req.body.student).toScVal(),
        nativeToScVal(req.body.amount, { type: "i128" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/sponsors/pools/:id
router.get("/pools/:id", [param("id").isInt({ min: 1 })], validate, async (req, res, next) => {
  try {
    const result = await invokeContract(CONTRACT_ID(), "get_pool", [
      nativeToScVal(parseInt(req.params.id), { type: "u64" }),
    ]);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
