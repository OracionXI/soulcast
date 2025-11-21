import prisma from '../config/database.js';

// Get all active models
export const getAllModels = async (req, res) => {
  try {
    const models = await prisma.model.findMany({
      where: { isActive: true },
      orderBy: { order: 'asc' },
    });
    
    res.json(models);
  } catch (error) {
    console.error('Get Models Error:', error);
    res.status(500).json({ error: 'Failed to fetch models' });
  }
};

// Get model by ID
export const getModelById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const model = await prisma.model.findUnique({
      where: { id },
    });
    
    if (!model) {
      return res.status(404).json({ error: 'Model not found' });
    }
    
    res.json(model);
  } catch (error) {
    console.error('Get Model Error:', error);
    res.status(500).json({ error: 'Failed to fetch model' });
  }
};

// Admin: Create new model (optional)
export const createModel = async (req, res) => {
  try {
    const { name, displayName, provider, description, isActive, order } = req.body;
    
    const model = await prisma.model.create({
      data: {
        name,
        displayName,
        provider,
        description,
        isActive: isActive !== undefined ? isActive : true,
        order: order || 0,
      },
    });
    
    res.status(201).json(model);
  } catch (error) {
    console.error('Create Model Error:', error);
    res.status(500).json({ error: 'Failed to create model' });
  }
};

// Admin: Update model (optional)
export const updateModel = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, displayName, provider, description, isActive, order } = req.body;
    
    const model = await prisma.model.update({
      where: { id },
      data: {
        name,
        displayName,
        provider,
        description,
        isActive,
        order,
      },
    });
    
    res.json(model);
  } catch (error) {
    console.error('Update Model Error:', error);
    res.status(500).json({ error: 'Failed to update model' });
  }
};

// Admin: Delete model (optional)
export const deleteModel = async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.model.delete({
      where: { id },
    });
    
    res.json({ message: 'Model deleted successfully' });
  } catch (error) {
    console.error('Delete Model Error:', error);
    res.status(500).json({ error: 'Failed to delete model' });
  }
};