import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export const validateObjectId = (paramName = 'id') => (req, _res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new AppError(`Invalid identifier for "${paramName}".`, 400, 'INVALID_ID'));
  }
  return next();
};
