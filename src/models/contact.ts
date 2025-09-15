import { Model, DataTypes } from 'sequelize';
import sequelize from './db';

// Define LinkPrecedence type
export type LinkPrecedence = 'primary' | 'secondary';

// Contact model interface
export interface ContactAttributes {
  id: number;
  phoneNumber?: string | null;
  email?: string | null;
  linkedId?: number | null;
  linkPrecedence: LinkPrecedence;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date | null;
}

// Contact model instance
export interface ContactInstance extends Model<ContactAttributes, Partial<ContactAttributes>>, ContactAttributes {}

// Define Contact model
const Contact = sequelize.define<ContactInstance>(
  'Contact',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    phoneNumber: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    linkedId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    linkPrecedence: {
      type: DataTypes.ENUM('primary', 'secondary'),
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'contacts',
    timestamps: true,
    paranoid: true, // This enables soft deletes (deletedAt)
  }
);

export default Contact;
