import { DataTypes, Model } from "sequelize";
import sequelize from "../config/db";

export interface Prices {
  standard: number;   // fixed price Uppsala – Arlanda, 1–4 passengers
  large: number;      // fixed price Uppsala – Arlanda, 5–8 passengers
  childSeat: number;  // fee for a mounted child seat
  routes: { to: string; price: number }[];
}

interface PriceSettingAttributes {
  id: number;
  data: Prices;
}

// Single-row table (id = 1) holding every price the admin can edit
export class PriceSetting
  extends Model<PriceSettingAttributes, PriceSettingAttributes>
  implements PriceSettingAttributes
{
  declare id: number;
  declare data: Prices;
}

PriceSetting.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
    },
    data: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'price_setting',
    timestamps: true,
  },
);
