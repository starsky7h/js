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
import { Search, Business } from '@mui/icons-material';
import { fetchProjects } from '../services/jiraAPI';
import { logger } from '../utils/logger';
import AppAlert from './AppAlert';
import { resolveError, resolveByCode } from '../utils/errorResolver';

const ProjectSelector = function ProjectSelector({ jiraConfig, onProjectSelected, onError, floatingAlerts }) {
  const [projects, setProjects] = useState([]);
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const projectsPerPage = 12;

  const loadProjects = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetchProjects(jiraConfig.baseUrl, jiraConfig);
      
      logger.debug('Projects API response:', response);
      
      // Handle different response formats from JIRA Server
      let projectsData = [];
      if (response.values && Array.isArray(response.values)) {
        // Standard format: { values: [...] }
        projectsData = response.values;
      } else if (Array.isArray(response)) {
        // Direct array format: [...]
        projectsData = response;
      } else if (response && typeof response === 'object') {
        // Object with projects
        projectsData = Object.values(response);
      }
      
      logger.debug('Processed projects data:', { count: projectsData.length });
      
      setProjects(projectsData);
      setFilteredProjects(projectsData);
    } catch (err) {
      setError(err);
      onError?.(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [jiraConfig]);

  useEffect(() => {
    const filtered = projects.filter(project =>
      project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.key?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredProjects(filtered);
    setPage(1);
  }, [searchTerm, projects]);

  const handleProjectClick = (project) => {
    setSelectedProject(project);
  };

  const handleContinue = () => {
    if (selectedProject) {
      onProjectSelected(selectedProject);
    }
  };

  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleChangePage = (event, value) => {
    setPage(value);
  };

  const paginatedProjects = filteredProjects.slice(
    (page - 1) * projectsPerPage,
    page * projectsPerPage
  );

  const getProjectTypeColor = (projectType) => {
    switch (projectType?.toLowerCase()) {
      case 'software':
        return 'primary';
      case 'business':
        return 'secondary';
      case 'service_desk':
        return 'success';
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
            Loading projects from JIRA...
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Select a Project
      </Typography>
      
      <Typography variant="body2" color="text.secondary" paragraph>
        Choose the project you want to analyze metrics for
      </Typography>

      <TextField
        fullWidth
        placeholder="Search projects..."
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

      {filteredProjects.length === 0 && !loading && (
        <AppAlert
          {...resolveByCode(projects.length === 0 ? 'NO_PROJECTS' : 'NO_SEARCH_MATCH')}
          floating={floatingAlerts}
          sx={{ mb: 3 }}
        />
      )}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {paginatedProjects.map((project) => (
          <Grid item xs={12} sm={6} md={4} key={project.id}>
            <Card
              sx={{
                cursor: 'pointer',
                transition: 'all 0.2s',
                border: selectedProject?.id === project.id ? 2 : 1,
                borderColor: selectedProject?.id === project.id ? 'primary.main' : 'grey.300',
                '&:hover': {
                  boxShadow: 3,
                  transform: 'translateY(-2px)'
                }
              }}
              onClick={() => handleProjectClick(project)}
            >
              <CardContent>
                <Box display="flex" alignItems="center" mb={1}>
                  <Business sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6" noWrap>
                    {project.name}
                  </Typography>
                </Box>
                
                <Chip
                  label={project.key}
                  size="small"
                  color="primary"
                  sx={{ mb: 1 }}
                />
                
                {project.projectTypeKey && (
                  <Chip
                    label={project.projectTypeKey}
                    size="small"
                    color={getProjectTypeColor(project.projectTypeKey)}
                    sx={{ mb: 1, ml: 1 }}
                  />
                )}
                
                {project.lead?.displayName && (
                  <Typography variant="body2" color="text.secondary">
                    Lead: {project.lead.displayName}
                  </Typography>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredProjects.length > projectsPerPage && (
        <Box display="flex" justifyContent="center" sx={{ mb: 3 }}>
          <Pagination
            count={Math.ceil(filteredProjects.length / projectsPerPage)}
            page={page}
            onChange={handleChangePage}
            color="primary"
          />
        </Box>
      )}

      <Box display="flex" justifyContent="space-between" alignItems="center">
        <Typography variant="body2" color="text.secondary">
          {filteredProjects.length} project{filteredProjects.length !== 1 ? 's' : ''} found
        </Typography>
        
        <Button
          variant="contained"
          disabled={!selectedProject}
          onClick={handleContinue}
          startIcon={<Business />}
        >
          Continue with {selectedProject?.name || 'Selected Project'}
        </Button>
      </Box>
    </Box>
  );
};

export default ProjectSelector;
