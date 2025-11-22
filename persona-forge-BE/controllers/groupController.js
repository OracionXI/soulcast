import prisma from '../config/database.js';

// Get all groups for authenticated user
export const getAllGroups = async (req, res) => {
  try {
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const groups = await prisma.group.findMany({
      where: { creatorId: userId },
      include: {
        members: {
          include: {
            character: {
              select: {
                id: true,
                name: true,
                title: true,
                imageUrl: true,
              }
            }
          }
        },
        _count: {
          select: { members: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(groups);
  } catch (error) {
    console.error('Get Groups Error:', error);
    res.status(500).json({ error: 'Failed to fetch groups', details: error.message });
  }
};

// Get single group by ID
export const getGroupById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const group = await prisma.group.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            character: true
          }
        },
        creator: {
          select: {
            id: true,
            email: true,
            name: true
          }
        }
      }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check if user is the creator
    if (group.creatorId !== userId) {
      return res.status(403).json({ error: 'You do not have access to this group' });
    }

    res.json(group);
  } catch (error) {
    console.error('Get Group Error:', error);
    res.status(500).json({ error: 'Failed to fetch group', details: error.message });
  }
};

// Create new group
export const createGroup = async (req, res) => {
  try {
    const { name, description, scenario, characterIds } = req.body;
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate input
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({ error: 'Group description is required' });
    }

    if (!characterIds || !Array.isArray(characterIds) || characterIds.length < 2) {
      return res.status(400).json({ error: 'At least 2 characters are required' });
    }

    // Verify all characters exist and belong to the user
    const characters = await prisma.character.findMany({
      where: {
        id: { in: characterIds },
        creatorId: userId
      }
    });

    if (characters.length !== characterIds.length) {
      return res.status(400).json({ 
        error: 'Some characters not found or you do not own them' 
      });
    }

    // Create group with members
    const group = await prisma.group.create({
      data: {
        name: name.trim(),
        description: description.trim(),
        scenario: scenario?.trim() || null,
        creatorId: userId,
        members: {
          create: characterIds.map(characterId => ({
            characterId
          }))
        }
      },
      include: {
        members: {
          include: {
            character: {
              select: {
                id: true,
                name: true,
                title: true,
                imageUrl: true,
              }
            }
          }
        }
      }
    });

    console.log('✅ Group created:', group.id, 'with', characterIds.length, 'members');
    res.status(201).json(group);
  } catch (error) {
    console.error('Create Group Error:', error);
    res.status(500).json({ error: 'Failed to create group', details: error.message });
  }
};

// Update group
export const updateGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, scenario, characterIds } = req.body;
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if group exists and user is creator
    const existingGroup = await prisma.group.findUnique({
      where: { id }
    });

    if (!existingGroup) {
      return res.status(404).json({ error: 'Group not found' });
    }

    if (existingGroup.creatorId !== userId) {
      return res.status(403).json({ error: 'You do not have permission to update this group' });
    }

    // Validate input
    if (name && !name.trim()) {
      return res.status(400).json({ error: 'Group name cannot be empty' });
    }

    if (description && !description.trim()) {
      return res.status(400).json({ error: 'Group description cannot be empty' });
    }

    if (characterIds && (!Array.isArray(characterIds) || characterIds.length < 2)) {
      return res.status(400).json({ error: 'At least 2 characters are required' });
    }

    // If characterIds provided, verify they belong to user
    if (characterIds) {
      const characters = await prisma.character.findMany({
        where: {
          id: { in: characterIds },
          creatorId: userId
        }
      });

      if (characters.length !== characterIds.length) {
        return res.status(400).json({ 
          error: 'Some characters not found or you do not own them' 
        });
      }
    }

    // Update group
    const updateData = {};
    if (name) updateData.name = name.trim();
    if (description) updateData.description = description.trim();
    if (scenario !== undefined) updateData.scenario = scenario?.trim() || null;

    const group = await prisma.group.update({
      where: { id },
      data: updateData,
      include: {
        members: {
          include: {
            character: {
              select: {
                id: true,
                name: true,
                title: true,
                imageUrl: true,
              }
            }
          }
        }
      }
    });

    // Update members if characterIds provided
    if (characterIds) {
      // Delete existing members
      await prisma.groupMember.deleteMany({
        where: { groupId: id }
      });

      // Create new members
      await prisma.groupMember.createMany({
        data: characterIds.map(characterId => ({
          groupId: id,
          characterId
        }))
      });

      // Fetch updated group with new members
      const updatedGroup = await prisma.group.findUnique({
        where: { id },
        include: {
          members: {
            include: {
              character: {
                select: {
                  id: true,
                  name: true,
                  title: true,
                  imageUrl: true,
                }
              }
            }
          }
        }
      });

      return res.json(updatedGroup);
    }

    res.json(group);
  } catch (error) {
    console.error('Update Group Error:', error);
    res.status(500).json({ error: 'Failed to update group', details: error.message });
  }
};

// Delete group
export const deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if group exists and user is creator
    const group = await prisma.group.findUnique({
      where: { id }
    });

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    if (group.creatorId !== userId) {
      return res.status(403).json({ error: 'You do not have permission to delete this group' });
    }

    // Delete group (members will be cascade deleted)
    await prisma.group.delete({
      where: { id }
    });

    console.log('✅ Group deleted:', id);
    res.json({ message: 'Group deleted successfully' });
  } catch (error) {
    console.error('Delete Group Error:', error);
    res.status(500).json({ error: 'Failed to delete group', details: error.message });
  }
};