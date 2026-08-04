import { Schema, model, models, Document, Types, Model } from "mongoose";

export interface ICategory extends Document {
  id: string;
  value: string; // slug, stable identifier stored on ScrapeJob.search.category
  label: string;
  subCategories: string[];
  active: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    value: { type: String, required: true, unique: true, trim: true, lowercase: true },
    label: { type: String, required: true, trim: true },
    subCategories: { type: [String], default: [] },
    active: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true, collection: "categories" }
);

const Category = (models.Category as Model<ICategory>) || model<ICategory>("Category", CategorySchema);
export default Category;
