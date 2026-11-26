import mongoose from 'mongoose';

const searchHistorySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    query: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    temp: {
      type: Number,
      required: true,
    },
    units: {
      type: String,
      enum: ['metric', 'imperial'],
      default: 'metric',
    },
    condition: {
      type: String,
      required: true,
      trim: true,
    },
    icon: {
      type: String,
      default: '01d',
    },
    lat: {
      type: Number,
    },
    lon: {
      type: Number,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

searchHistorySchema.index({ user: 1, createdAt: -1 });

const SearchHistory = mongoose.model('SearchHistory', searchHistorySchema);
export default SearchHistory;
