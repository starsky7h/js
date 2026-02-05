"""
Property-based tests for Jira settings service.
Feature: backend-auth-jira-settings
"""
import pytest
from hypothesis import given, strategies as st, settings as hypothesis_settings

from app.services.auth_service import AuthService
from app.services.settings_service import SettingsService
from app.repositories.user_repository import UserRepository
from app.repositories.settings_repository import SettingsRepository


# Helper strategies
@st.composite
def strong_password(draw):
    """Generate password that meets strength requirements."""
    length = draw(st.integers(min_value=8, max_value=50))
    uppercase = draw(st.text(alphabet=st.characters(whitelist_categories=('Lu',)), min_size=1, max_size=1))
    lowercase = draw(st.text(alphabet=st.characters(whitelist_categories=('Ll',)), min_size=1, max_size=1))
    digit = draw(st.text(alphabet='0123456789', min_size=1, max_size=1))
    remaining_length = max(0, length - 3)
    remaining = draw(st.text(
        alphabet=st.characters(min_codepoint=33, max_codepoint=126),
        min_size=remaining_length,
        max_size=remaining_length
    ))
    password_chars = list(uppercase + lowercase + digit + remaining)
    draw(st.randoms()).shuffle(password_chars)
    return ''.join(password_chars)


@st.composite
def jira_url(draw):
    """Generate valid Jira URL."""
    protocol = draw(st.sampled_from(['http://', 'https://']))
    domain = draw(st.text(alphabet=st.characters(whitelist_categories=('Ll', 'Nd')), min_size=3, max_size=20))
    tld = draw(st.sampled_from(['.com', '.net', '.org', '.io']))
    return f"{protocol}{domain}{tld}"


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=strong_password(),
    jira_url_val=jira_url(),
    jira_email=st.emails(),
    token=st.text(min_size=10, max_size=100)
)
@hypothesis_settings(max_examples=50)
async def test_property_11_cloud_settings_encryption_round_trip(
    test_db, email, password, jira_url_val, jira_email, token
):
    """
    Property 11: Settings storage and encryption round-trip for Cloud
    
    For any authenticated user and valid Jira Cloud settings (jira_url, email, token),
    storing the settings and then retrieving them should return the same values,
    with the token being encrypted in the database but decrypted in the response.
    
    Validates: Requirements 5.1, 5.4, 6.1, 6.2, 6.5
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    # Register user
    user = await auth_service.register_user(email, password)
    
    # Act: create cloud settings
    created_settings = await settings_service.create_settings(
        user_id=str(user.id),
        jira_type="cloud",
        jira_url=jira_url_val,
        email=jira_email,
        token=token
    )
    
    # Assert: settings created
    assert created_settings is not None
    assert created_settings.jira_type == "cloud"
    assert created_settings.jira_url == jira_url_val
    assert created_settings.email == jira_email
    assert created_settings.encrypted_token == token  # Decrypted in response
    
    # Act: retrieve settings
    retrieved_settings = await settings_service.get_settings(str(user.id))
    
    # Assert: retrieved settings match original values
    assert retrieved_settings is not None
    assert retrieved_settings.jira_type == "cloud"
    assert retrieved_settings.jira_url == jira_url_val
    assert retrieved_settings.email == jira_email
    assert retrieved_settings.encrypted_token == token  # Decrypted in response
    
    # Verify token is encrypted in database
    db_settings = await settings_repo.get_by_user_id(str(user.id))
    assert db_settings.encrypted_token != token  # Should be encrypted


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=strong_password(),
    jira_url_val=jira_url(),
    username=st.text(min_size=3, max_size=50),
    jira_password=strong_password()
)
@hypothesis_settings(max_examples=50)
async def test_property_12_server_settings_encryption_round_trip(
    test_db, email, password, jira_url_val, username, jira_password
):
    """
    Property 12: Settings storage and encryption round-trip for Server
    
    For any authenticated user and valid Jira Server settings (jira_url, username, password),
    storing the settings and then retrieving them should return the same values,
    with the password being encrypted in the database but decrypted in the response.
    
    Validates: Requirements 5.2, 5.4, 6.1, 6.2, 6.6
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    # Register user
    user = await auth_service.register_user(email, password)
    
    # Act: create server settings
    created_settings = await settings_service.create_settings(
        user_id=str(user.id),
        jira_type="server",
        jira_url=jira_url_val,
        username=username,
        password=jira_password
    )
    
    # Assert: settings created
    assert created_settings is not None
    assert created_settings.jira_type == "server"
    assert created_settings.jira_url == jira_url_val
    assert created_settings.username == username
    assert created_settings.encrypted_password == jira_password  # Decrypted in response
    
    # Act: retrieve settings
    retrieved_settings = await settings_service.get_settings(str(user.id))
    
    # Assert: retrieved settings match original values
    assert retrieved_settings is not None
    assert retrieved_settings.jira_type == "server"
    assert retrieved_settings.jira_url == jira_url_val
    assert retrieved_settings.username == username
    assert retrieved_settings.encrypted_password == jira_password  # Decrypted in response
    
    # Verify password is encrypted in database
    db_settings = await settings_repo.get_by_user_id(str(user.id))
    assert db_settings.encrypted_password != jira_password  # Should be encrypted



@pytest.mark.property_test
@given(
    email=st.emails(),
    password=strong_password(),
    jira_url_val=jira_url(),
    jira_email=st.emails(),
    token=st.text(min_size=10, max_size=100),
    new_token=st.text(min_size=10, max_size=100)
)
@hypothesis_settings(max_examples=30)
async def test_property_13_settings_update_replaces_old_values(
    test_db, email, password, jira_url_val, jira_email, token, new_token
):
    """
    Property 13: Settings update replaces old values
    
    For any authenticated user with existing settings, updating the settings with new values
    should replace the old values, and subsequent retrieval should return the new values.
    
    Validates: Requirements 5.3
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    # Register user and create initial settings
    user = await auth_service.register_user(email, password)
    await settings_service.create_settings(
        user_id=str(user.id),
        jira_type="cloud",
        jira_url=jira_url_val,
        email=jira_email,
        token=token
    )
    
    # Act: update settings with new token
    new_url = jira_url_val + "/updated"
    updated_settings = await settings_service.update_settings(
        user_id=str(user.id),
        jira_type="cloud",
        jira_url=new_url,
        email=jira_email,
        token=new_token
    )
    
    # Assert: settings updated
    assert updated_settings.jira_url == new_url
    assert updated_settings.encrypted_token == new_token
    
    # Act: retrieve settings
    retrieved_settings = await settings_service.get_settings(str(user.id))
    
    # Assert: retrieved settings have new values
    assert retrieved_settings.jira_url == new_url
    assert retrieved_settings.encrypted_token == new_token
    assert retrieved_settings.encrypted_token != token  # Old token replaced


@pytest.mark.property_test
@given(
    invalid_type=st.text(min_size=1, max_size=20).filter(lambda x: x not in ("server", "cloud"))
)
@hypothesis_settings(max_examples=30)
async def test_property_14_settings_type_validation(test_db, invalid_type):
    """
    Property 14: Settings type validation
    
    For any settings submission with jira_type not equal to "server" or "cloud",
    the system should return a validation error.
    
    Validates: Requirements 5.6
    """
    # Arrange
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    # Act & Assert: invalid type should raise ValueError
    with pytest.raises(ValueError, match="jira_type must be 'server' or 'cloud'"):
        await settings_service.create_settings(
            user_id="test-user-id",
            jira_type=invalid_type,
            jira_url="https://jira.example.com",
            email="test@example.com",
            token="test-token"
        )


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=strong_password(),
    jira_url_val=jira_url()
)
@hypothesis_settings(max_examples=30)
async def test_property_15_cloud_settings_validation(test_db, email, password, jira_url_val):
    """
    Property 15: Cloud settings validation
    
    For any settings submission with type "cloud", if jira_url, email, or token is empty,
    the system should return a validation error.
    
    Validates: Requirements 5.7
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    user = await auth_service.register_user(email, password)
    
    # Act & Assert: missing email should raise ValueError
    with pytest.raises(ValueError, match="email is required for cloud type"):
        await settings_service.create_settings(
            user_id=str(user.id),
            jira_type="cloud",
            jira_url=jira_url_val,
            email=None,
            token="test-token"
        )
    
    # Act & Assert: missing token should raise ValueError
    with pytest.raises(ValueError, match="token is required for cloud type"):
        await settings_service.create_settings(
            user_id=str(user.id),
            jira_type="cloud",
            jira_url=jira_url_val,
            email="test@example.com",
            token=None
        )


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=strong_password(),
    jira_url_val=jira_url()
)
@hypothesis_settings(max_examples=30)
async def test_property_16_server_settings_validation(test_db, email, password, jira_url_val):
    """
    Property 16: Server settings validation
    
    For any settings submission with type "server", if jira_url, username, or password is empty,
    the system should return a validation error.
    
    Validates: Requirements 5.8
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    user = await auth_service.register_user(email, password)
    
    # Act & Assert: missing username should raise ValueError
    with pytest.raises(ValueError, match="username is required for server type"):
        await settings_service.create_settings(
            user_id=str(user.id),
            jira_type="server",
            jira_url=jira_url_val,
            username=None,
            password="test-password"
        )
    
    # Act & Assert: missing password should raise ValueError
    with pytest.raises(ValueError, match="password is required for server type"):
        await settings_service.create_settings(
            user_id=str(user.id),
            jira_type="server",
            jira_url=jira_url_val,
            username="testuser",
            password=None
        )


@pytest.mark.property_test
@given(
    email1=st.emails(),
    email2=st.emails().filter(lambda x: x != email1 if 'email1' in locals() else True),
    password=strong_password(),
    jira_url_val=jira_url(),
    token=st.text(min_size=10, max_size=100)
)
@hypothesis_settings(max_examples=30)
async def test_property_17_settings_isolation_between_users(
    test_db, email1, email2, password, jira_url_val, token
):
    """
    Property 17: Settings isolation between users
    
    For any two different authenticated users, each user should only be able to retrieve,
    update, and delete their own settings, not the other user's settings.
    
    Validates: Requirements 6.4, 7.2
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    # Register two users
    user1 = await auth_service.register_user(email1, password)
    user2 = await auth_service.register_user(email2, password)
    
    # Create settings for user1
    await settings_service.create_settings(
        user_id=str(user1.id),
        jira_type="cloud",
        jira_url=jira_url_val,
        email=email1,
        token=token
    )
    
    # Act: user2 tries to get user1's settings
    user2_settings = await settings_service.get_settings(str(user2.id))
    
    # Assert: user2 should not see user1's settings
    assert user2_settings is None
    
    # Act: user1 can get their own settings
    user1_settings = await settings_service.get_settings(str(user1.id))
    
    # Assert: user1 can see their settings
    assert user1_settings is not None
    assert user1_settings.email == email1


@pytest.mark.property_test
@given(
    email=st.emails(),
    password=strong_password(),
    jira_url_val=jira_url(),
    token=st.text(min_size=10, max_size=100)
)
@hypothesis_settings(max_examples=30)
async def test_property_18_settings_deletion_removes_data(
    test_db, email, password, jira_url_val, token
):
    """
    Property 18: Settings deletion removes data
    
    For any authenticated user with existing settings, deleting the settings should remove them
    from the database, and subsequent retrieval should return not found.
    
    Validates: Requirements 7.1
    """
    # Arrange
    user_repo = UserRepository(test_db)
    auth_service = AuthService(user_repo)
    settings_repo = SettingsRepository(test_db)
    settings_service = SettingsService(settings_repo)
    
    # Register user and create settings
    user = await auth_service.register_user(email, password)
    await settings_service.create_settings(
        user_id=str(user.id),
        jira_type="cloud",
        jira_url=jira_url_val,
        email=email,
        token=token
    )
    
    # Verify settings exist
    settings = await settings_service.get_settings(str(user.id))
    assert settings is not None
    
    # Act: delete settings
    deleted = await settings_service.delete_settings(str(user.id))
    
    # Assert: deletion successful
    assert deleted is True
    
    # Act: try to retrieve deleted settings
    settings_after_delete = await settings_service.get_settings(str(user.id))
    
    # Assert: settings not found
    assert settings_after_delete is None
