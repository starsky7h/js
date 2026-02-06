import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  TextField,
  InputAdornment,
  Chip,
  CircularProgress,
  Pagination
} from '@mui/material';
import { Search, Dashboard } from '@mui/icons-material';
import { fetchProjectBoards } from '../services/jiraAPI';
import AppAlert from './AppAlert';
import { resolveError, resolveByCode } from '../utils/errorResolver';

const BoardSelector = function BoardSelector({ jiraConfig, project, onBoardSelected, onError, floatingAlerts }) {
  const [boards, setBoards] = useState([]);
  const [filteredBoards, setFilteredBoards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const boardsPerPage = 12;

  const loadBoards = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetchProjectBoards(jiraConfig.baseUrl, project.key, jiraConfig);
      
      if (response.values) {
        setBoards(response.values);
        setFilteredBoards(response.values);
      } else {
        setBoards([]);
        setFilteredBoards([]);
      }
    } catch (err) {
      setError(err);
      onError?.(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (project) {
      loadBoards();
    }
  }, [project, jiraConfig]);

  useEffect(() => {
    const filtered = boards.filter(board =>
      board.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      board.type?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredBoards(filtered);
    setPage(1);
  }, [searchTerm, boards]);

  const handleBoardClick = (board) => {
    setSelectedBoard(board);
  };

  const handleContinue = () => {
    if (selectedBoard) {
      onBoardSelected(selectedBoard);
    }
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleChangePage = (event, value) => {
    setPage(value);
  };

  const paginatedBoards = filteredBoards.slice(
    (page - 1) * boardsPerPage,
    page * boardsPerPage
  );

  const getBoardTypeColor = (type) => {
    switch (type?.toLowerCase()) {
      case 'scrum':
        return 'primary';
      case 'kanban':
        return 'secondary';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <Box textAlign="center">
          <CircularProgress size={60} />
          <Typography variant="h6" sx={{ mt: 2 }}>
            Loading boards for project {project?.name}...
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Select a Board
      </Typography>
      
      <Typography variant="body2" color="text.secondary" paragraph>
        Choose the board from project "{project?.name}" you want to analyze metrics for
      </Typography>

      <TextField
        fullWidth
        placeholder="Search boards..."
        value={searchTerm}
        onChange={handleSearchChange}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Search />
            </InputAdornment>
          ),
        }}
        sx={{ mb: 3 }}
      />

      {error && !(floatingAlerts && onError) && (
        <AppAlert
          {...resolveError(error)}
          onClose={() => setError('')}
          floating={floatingAlerts}
          sx={{ mb: 3 }}
        />
      )}

      {filteredBoards.length === 0 && !loading && (
        <AppAlert
          {...resolveByCode(boards.length === 0 ? 'NO_BOARDS' : 'NO_SEARCH_MATCH')}
          floating={floatingAlerts}
          sx={{ mb: 3 }}
        />
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {paginatedBoards.map((board) => (
          <Grid item xs={12} sm={6} md={4} key={board.id}>
            <Card
              sx={{
                cursor: 'pointer',
                transition: 'all 0.2s',
                border: selectedBoard?.id === board.id ? 2 : 1,
                borderColor: selectedBoard?.id === board.id ? 'primary.main' : 'grey.300',
                '&:hover': {
                  boxShadow: 3,
                  transform: 'translateY(-2px)'
                }
              }}
              onClick={() => handleBoardClick(board)}
            >
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Dashboard sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6" noWrap>
                    {board.name}
                  </Typography>
                </Box>
                
                {board.type && (
                  <Chip
                    label={board.type}
                    size="small"
                    color={getBoardTypeColor(board.type)}
                    sx={{ mb: 1 }}
                  />
                )}
                
                {board.location?.displayName && (
                  <Typography variant="body2" color="text.secondary">
                    Project: {board.location.displayName}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredBoards.length > boardsPerPage && (
        <Box display="flex" justifyContent="center" sx={{ mb: 3 }}>
          <Pagination
            count={Math.ceil(filteredBoards.length / boardsPerPage)}
            page={page}
            onChange={handleChangePage}
            color="primary"
          />
        </Box>
      )}

      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Typography variant="body2" color="text.secondary">
          {filteredBoards.length} board{filteredBoards.length !== 1 ? 's' : ''} found for {project?.name}
        </Typography>
        
        <Button
          variant="contained"
          disabled={!selectedBoard}
          onClick={handleContinue}
          startIcon={<Dashboard />}
        >
          Continue with {selectedBoard?.name || 'Selected Board'}
        </Button>
      </Box>
    </Box>
  );
};

export default BoardSelector;
