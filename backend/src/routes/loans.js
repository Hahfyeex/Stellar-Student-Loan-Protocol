import { Router } from "express";
import { body, param, validationResult } from "express-validator";
import { invokeContract, nativeToScVal, Address } from "../stellar.js";

const router = Router();
const CONTRACT_ID = () => process.env.LOAN_CONTRACT_ID;

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  next();
}

// POST /api/loans/apply
router.post(
  "/apply",
  [
    body("borrower").isString().notEmpty(),
    body("amount").isInt({ min: 1 }),
    body("interestBps").isInt({ min: 0, max: 10000 }),
    body("durationMonths").isInt({ min: 1 }),
    body("purpose").isString().notEmpty(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { borrower, amount, interestBps, durationMonths, purpose } = req.body;
      const result = await invokeContract(CONTRACT_ID(), "apply_loan", [
        new Address(borrower).toScVal(),
        nativeToScVal(amount, { type: "i128" }),
        nativeToScVal(interestBps, { type: "u32" }),
        nativeToScVal(durationMonths, { type: "u32" }),
        nativeToScVal(purpose, { type: "symbol" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/loans/:id/disburse
router.post(
  "/:id/disburse",
  [param("id").isInt({ min: 1 })],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "disburse", [
        nativeToScVal(parseInt(req.params.id), { type: "u64" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/loans/:id/repay
router.post(
  "/:id/repay",
  [param("id").isInt({ min: 1 }), body("amount").isInt({ min: 1 })],
  validate,
  async (req, res, next) => {
    try {
      const result = await invokeContract(CONTRACT_ID(), "repay", [
        nativeToScVal(parseInt(req.params.id), { type: "u64" }),
        nativeToScVal(req.body.amount, { type: "i128" }),
      ]);
      res.json({ success: true, result });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/loans/:id
router.get("/:id", [param("id").isInt({ min: 1 })], validate, async (req, res, next) => {
  try {
    const result = await invokeContract(CONTRACT_ID(), "get_loan", [
      nativeToScVal(parseInt(req.params.id), { type: "u64" }),
    ]);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
