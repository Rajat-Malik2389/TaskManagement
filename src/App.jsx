import React, { useState, useEffect } from 'react';

// Custom Hook for Local Storage
const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = (value) => {
    try {
      setStoredValue(value);
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  };

  return [storedValue, setValue];
};

// Utility function to generate unique IDs
const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

// Card Component
const Card = ({ card, onEdit, onDelete, onMove }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(card.title);
  const [editDescription, setEditDescription] = useState(card.description || '');
  const [showDetails, setShowDetails] = useState(false);

  const handleSave = () => {
    onEdit(card.id, {
      ...card,
      title: editTitle,
      description: editDescription
    });
    setIsEditing(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
      setEditTitle(card.title);
      setEditDescription(card.description || '');
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div 
      className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 mb-3 cursor-pointer hover:shadow-md transition-shadow"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', JSON.stringify(card));
      }}
      onClick={() => setShowDetails(true)}
    >
      {isEditing ? (
        <div onClick={(e) => e.stopPropagation()}>
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onKeyDown={handleKeyPress}
            onBlur={handleSave}
            className="w-full p-2 border rounded mb-2 text-sm"
            autoFocus
          />
          <textarea
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            onKeyDown={handleKeyPress}
            onBlur={handleSave}
            placeholder="Add description..."
            className="w-full p-2 border rounded text-sm resize-none"
            rows="2"
          />
        </div>
      ) : (
        <>
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-sm font-medium text-gray-900 flex-1">{card.title}</h4>
            <div className="flex gap-1 ml-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsEditing(true);
                }}
                className="text-gray-400 hover:text-gray-600 p-1 text-xs"
                title="Edit"
              >
                ✏️
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(card.id);
                }}
                className="text-gray-400 hover:text-red-600 p-1 text-xs"
                title="Delete"
              >
                ✕
              </button>
            </div>
          </div>
          
          {card.description && (
            <p className="text-xs text-gray-600 mb-2">{card.description.substring(0, 100)}{card.description.length > 100 ? '...' : ''}</p>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {card.priority && (
                <span className={`px-2 py-1 rounded-full text-xs border ${getPriorityColor(card.priority)}`}>
                  {card.priority}
                </span>
              )}
              {card.dueDate && (
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <span>📅</span>
                  <span>{new Date(card.dueDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>
            {card.assignee && (
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <span>👤</span>
                <span>{card.assignee}</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* Card Details Modal */}
      {showDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowDetails(false)}>
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-96 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-semibold">{card.title}</h3>
              <button onClick={() => setShowDetails(false)} className="text-gray-400 hover:text-gray-600 text-xl">
                ✕
              </button>
            </div>
            
            {card.description && (
              <div className="mb-4">
                <h4 className="font-medium mb-2">Description</h4>
                <p className="text-gray-600 text-sm whitespace-pre-wrap">{card.description}</p>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <h4 className="font-medium mb-1">Priority</h4>
                <span className={`px-2 py-1 rounded-full text-xs border ${getPriorityColor(card.priority)}`}>
                  {card.priority || 'None'}
                </span>
              </div>
              <div>
                <h4 className="font-medium mb-1">Due Date</h4>
                <p className="text-sm text-gray-600">{card.dueDate ? new Date(card.dueDate).toLocaleDateString() : 'Not set'}</p>
              </div>
            </div>
            
            {card.assignee && (
              <div className="mb-4">
                <h4 className="font-medium mb-1">Assignee</h4>
                <p className="text-sm text-gray-600">{card.assignee}</p>
              </div>
            )}
            
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowDetails(false);
                  setIsEditing(true);
                }}
                className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
              >
                Edit Card
              </button>
              <button
                onClick={() => {
                  onDelete(card.id);
                  setShowDetails(false);
                }}
                className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600"
              >
                Delete Card
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// List Component
const List = ({ list, onAddCard, onEditCard, onDeleteCard, onEditList, onDeleteList, onMoveCard }) => {
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardDescription, setNewCardDescription] = useState('');
  const [newCardPriority, setNewCardPriority] = useState('');
  const [newCardDueDate, setNewCardDueDate] = useState('');
  const [newCardAssignee, setNewCardAssignee] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState(list.title);

  const handleAddCard = () => {
    if (newCardTitle.trim()) {
      const newCard = {
        id: generateId(),
        title: newCardTitle.trim(),
        description: newCardDescription.trim(),
        priority: newCardPriority || null,
        dueDate: newCardDueDate || null,
        assignee: newCardAssignee.trim() || null,
        createdAt: new Date().toISOString()
      };
      onAddCard(list.id, newCard);
      setNewCardTitle('');
      setNewCardDescription('');
      setNewCardPriority('');
      setNewCardDueDate('');
      setNewCardAssignee('');
      setIsAddingCard(false);
    }
  };

  const handleEditTitle = () => {
    onEditList(list.id, { ...list, title: editTitle });
    setIsEditingTitle(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    try {
      const cardData = JSON.parse(e.dataTransfer.getData('text/plain'));
      onMoveCard(cardData, list.id);
    } catch (error) {
      console.error('Error dropping card:', error);
    }
  };

  return (
    <div 
      className="bg-gray-100 rounded-lg p-4 min-w-80 max-w-80"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="flex items-center justify-between mb-4">
        {isEditingTitle ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleEditTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEditTitle();
              if (e.key === 'Escape') {
                setEditTitle(list.title);
                setIsEditingTitle(false);
              }
            }}
            className="text-lg font-semibold bg-transparent border-b-2 border-blue-500 outline-none"
            autoFocus
          />
        ) : (
          <h3 
            className="text-lg font-semibold text-gray-800 cursor-pointer hover:text-blue-600"
            onClick={() => setIsEditingTitle(true)}
          >
            {list.title} ({list.cards.length})
          </h3>
        )}
        
        <button
          onClick={() => onDeleteList(list.id)}
          className="text-gray-400 hover:text-red-600 text-lg"
          title="Delete List"
        >
          ✕
        </button>
      </div>

      <div className="space-y-2 mb-4 max-h-96 overflow-y-auto">
        {list.cards.map(card => (
          <Card
            key={card.id}
            card={card}
            onEdit={onEditCard}
            onDelete={onDeleteCard}
            onMove={onMoveCard}
          />
        ))}
      </div>

      {isAddingCard ? (
        <div className="space-y-2">
          <input
            type="text"
            value={newCardTitle}
            onChange={(e) => setNewCardTitle(e.target.value)}
            placeholder="Enter card title..."
            className="w-full p-2 border rounded text-sm"
            autoFocus
          />
          <textarea
            value={newCardDescription}
            onChange={(e) => setNewCardDescription(e.target.value)}
            placeholder="Enter description (optional)..."
            className="w-full p-2 border rounded text-sm resize-none"
            rows="2"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newCardPriority}
              onChange={(e) => setNewCardPriority(e.target.value)}
              className="p-2 border rounded text-sm"
            >
              <option value="">Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <input
              type="date"
              value={newCardDueDate}
              onChange={(e) => setNewCardDueDate(e.target.value)}
              className="p-2 border rounded text-sm"
            />
          </div>
          <input
            type="text"
            value={newCardAssignee}
            onChange={(e) => setNewCardAssignee(e.target.value)}
            placeholder="Assignee (optional)..."
            className="w-full p-2 border rounded text-sm"
          />
          <div className="flex gap-2">
            <button
              onClick={handleAddCard}
              className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
            >
              Add Card
            </button>
            <button
              onClick={() => {
                setIsAddingCard(false);
                setNewCardTitle('');
                setNewCardDescription('');
                setNewCardPriority('');
                setNewCardDueDate('');
                setNewCardAssignee('');
              }}
              className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsAddingCard(true)}
          className="w-full flex items-center justify-center gap-2 p-2 text-gray-600 hover:bg-gray-200 rounded transition-colors"
        >
          <span className="text-lg">+</span>
          Add a card
        </button>
      )}
    </div>
  );
};

// Main App Component
const App = () => {
  const [boards, setBoards] = useLocalStorage('taskManagement_boards', [
    {
      id: 'board1',
      title: 'My Project Board',
      lists: [
        {
          id: 'list1',
          title: 'To Do',
          cards: [
            {
              id: 'card1',
              title: 'Design landing page',
              description: 'Create wireframes and mockups for the new landing page',
              priority: 'high',
              dueDate: '2024-01-15',
              assignee: 'John Doe',
              createdAt: new Date().toISOString()
            },
            {
              id: 'card2',
              title: 'Set up database',
              description: 'Configure PostgreSQL database for the application',
              priority: 'medium',
              dueDate: '2024-01-20',
              assignee: 'Jane Smith',
              createdAt: new Date().toISOString()
            }
          ]
        },
        {
          id: 'list2',
          title: 'In Progress',
          cards: [
            {
              id: 'card3',
              title: 'Implement user authentication',
              description: 'Add login and registration functionality',
              priority: 'high',
              dueDate: '2024-01-18',
              assignee: 'Mike Johnson',
              createdAt: new Date().toISOString()
            }
          ]
        },
        {
          id: 'list3',
          title: 'Done',
          cards: [
            {
              id: 'card4',
              title: 'Project setup',
              description: 'Initialize React project with necessary dependencies',
              priority: 'medium',
              dueDate: null,
              assignee: 'John Doe',
              createdAt: new Date().toISOString()
            }
          ]
        }
      ]
    }
  ]);

  const [currentBoard, setCurrentBoard] = useState(0);
  const [isAddingList, setIsAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [isAddingBoard, setIsAddingBoard] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');

  const handleAddBoard = () => {
    if (newBoardTitle.trim()) {
      const newBoard = {
        id: generateId(),
        title: newBoardTitle.trim(),
        lists: []
      };
      setBoards([...boards, newBoard]);
      setCurrentBoard(boards.length);
      setNewBoardTitle('');
      setIsAddingBoard(false);
    }
  };

  const handleDeleteBoard = (boardIndex) => {
    if (boards.length > 1) {
      const newBoards = boards.filter((_, index) => index !== boardIndex);
      setBoards(newBoards);
      setCurrentBoard(Math.max(0, boardIndex - 1));
    }
  };

  const handleAddList = () => {
    if (newListTitle.trim()) {
      const newList = {
        id: generateId(),
        title: newListTitle.trim(),
        cards: []
      };
      
      const updatedBoards = [...boards];
      updatedBoards[currentBoard].lists.push(newList);
      setBoards(updatedBoards);
      setNewListTitle('');
      setIsAddingList(false);
    }
  };

  const handleEditList = (listId, updatedList) => {
    const updatedBoards = [...boards];
    const listIndex = updatedBoards[currentBoard].lists.findIndex(list => list.id === listId);
    if (listIndex !== -1) {
      updatedBoards[currentBoard].lists[listIndex] = updatedList;
      setBoards(updatedBoards);
    }
  };

  const handleDeleteList = (listId) => {
    const updatedBoards = [...boards];
    updatedBoards[currentBoard].lists = updatedBoards[currentBoard].lists.filter(list => list.id !== listId);
    setBoards(updatedBoards);
  };

  const handleAddCard = (listId, newCard) => {
    const updatedBoards = [...boards];
    const listIndex = updatedBoards[currentBoard].lists.findIndex(list => list.id === listId);
    if (listIndex !== -1) {
      updatedBoards[currentBoard].lists[listIndex].cards.push(newCard);
      setBoards(updatedBoards);
    }
  };

  const handleEditCard = (cardId, updatedCard) => {
    const updatedBoards = [...boards];
    updatedBoards[currentBoard].lists.forEach(list => {
      const cardIndex = list.cards.findIndex(card => card.id === cardId);
      if (cardIndex !== -1) {
        list.cards[cardIndex] = updatedCard;
      }
    });
    setBoards(updatedBoards);
  };

  const handleDeleteCard = (cardId) => {
    const updatedBoards = [...boards];
    updatedBoards[currentBoard].lists.forEach(list => {
      list.cards = list.cards.filter(card => card.id !== cardId);
    });
    setBoards(updatedBoards);
  };

  const handleMoveCard = (card, targetListId) => {
    const updatedBoards = [...boards];
    const currentLists = updatedBoards[currentBoard].lists;
    
    // Remove card from current list
    currentLists.forEach(list => {
      list.cards = list.cards.filter(c => c.id !== card.id);
    });
    
    // Add card to target list
    const targetListIndex = currentLists.findIndex(list => list.id === targetListId);
    if (targetListIndex !== -1) {
      currentLists[targetListIndex].cards.push(card);
    }
    
    setBoards(updatedBoards);
  };

  if (boards.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 shadow-lg">
          <h1 className="text-2xl font-bold mb-4">Welcome to Task Manager</h1>
          <p className="text-gray-600 mb-4">Create your first board to get started!</p>
          <div className="space-y-2">
            <input
              type="text"
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              placeholder="Enter board title..."
              className="w-full p-2 border rounded"
            />
            <button
              onClick={handleAddBoard}
              className="w-full bg-blue-500 text-white p-2 rounded hover:bg-blue-600"
            >
              Create Board
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-400 to-purple-600">
      {/* Header */}
      <div className="bg-white shadow-sm p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-800">📋 Task Manager</h1>
            <div className="flex items-center gap-2">
              <select
                value={currentBoard}
                onChange={(e) => setCurrentBoard(parseInt(e.target.value))}
                className="p-2 border rounded text-sm"
              >
                {boards.map((board, index) => (
                  <option key={board.id} value={index}>{board.title}</option>
                ))}
              </select>
              {boards.length > 1 && (
                <button
                  onClick={() => handleDeleteBoard(currentBoard)}
                  className="text-red-500 hover:text-red-700 p-1 text-lg"
                  title="Delete Board"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
          <button
            onClick={() => setIsAddingBoard(true)}
            className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            <span>+</span>
            New Board
          </button>
        </div>
      </div>

      {/* Add Board Modal */}
      {isAddingBoard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Create New Board</h3>
            <input
              type="text"
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              placeholder="Enter board title..."
              className="w-full p-2 border rounded mb-4"
              autoFocus
            />
            <div className="flex gap-2">
              <button
                onClick={handleAddBoard}
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
              >
                Create
              </button>
              <button
                onClick={() => {
                  setIsAddingBoard(false);
                  setNewBoardTitle('');
                }}
                className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Board Content */}
      <div className="p-6">
        <div className="flex gap-6 overflow-x-auto pb-4">
          {boards[currentBoard]?.lists.map(list => (
            <List
              key={list.id}
              list={list}
              onAddCard={handleAddCard}
              onEditCard={handleEditCard}
              onDeleteCard={handleDeleteCard}
              onEditList={handleEditList}
              onDeleteList={handleDeleteList}
              onMoveCard={handleMoveCard}
            />
          ))}
          
          {/* Add List Button */}
          {isAddingList ? (
            <div className="bg-gray-100 rounded-lg p-4 min-w-80 max-w-80">
              <input
                type="text"
                value={newListTitle}
                onChange={(e) => setNewListTitle(e.target.value)}
                placeholder="Enter list title..."
                className="w-full p-2 border rounded mb-2"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddList}
                  className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
                >
                  Add List
                </button>
                <button
                  onClick={() => {
                    setIsAddingList(false);
                    setNewListTitle('');
                  }}
                  className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setIsAddingList(true)}
              className="bg-gray-200 hover:bg-gray-300 rounded-lg p-4 min-w-80 max-w-80 flex items-center justify-center gap-2 text-gray-600 transition-colors"
            >
              <span className="text-lg">+</span>
              Add another list
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;