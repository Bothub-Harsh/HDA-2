const { Category, Product } = require('../models');
const { getFileUrl } = require('../services/storageService');
const { NotFoundError, sendSuccess } = require('../utils/errors');

async function listCategories(req, res, next) {
  try {
    const categories = await Category.findAll({
      where: { isActive: true },
      order: [
        ['sortOrder', 'ASC'],
        ['name', 'ASC'],
      ],
    });

    const formatted = await Promise.all(
      categories.map(async (cat) => {
        const productCount = await Product.count({
          where: { categoryId: cat.id, isActive: true },
        });
        return {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          parentId: cat.parentId,
          sortOrder: cat.sortOrder,
          imageKey: cat.imageKey,
          imageUrl: cat.imageKey ? await getFileUrl(cat.imageKey) : null,
          productCount,
        };
      })
    );

    return sendSuccess(res, { data: { categories: formatted } });
  } catch (err) {
    return next(err);
  }
}

async function getCategory(req, res, next) {
  try {
    const category = await Category.findOne({
      where: { slug: req.params.slug, isActive: true },
    });
    if (!category) throw new NotFoundError('Category not found');

    return sendSuccess(res, {
      data: {
        category: {
          ...category.toJSON(),
          imageUrl: category.imageKey ? await getFileUrl(category.imageKey) : null,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listCategories,
  getCategory,
};
